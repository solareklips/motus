import { getStore } from "@netlify/blobs";
import { scryptSync, randomBytes, timingSafeEqual, createHash } from "node:crypto";

export const config = { path: "/api/*" };

const TEST_KEYS = ["hip_flexors", "hamstrings", "hip_rotators", "thoracic", "shoulders", "ankles", "squat_mobility", "lower_back"];
const EQUIPMENT_KEYS = ["roller", "ball", "band", "stick", "barbell", "wall", "box", "rack", "plate", "medicine_ball", "massage_gun"];
const TOKEN_MAX_AGE_MS = 180 * 24 * 3600 * 1000; // log ind igen efter ca. 6 måneder

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });

const sha = (t) => createHash("sha256").update(t).digest("hex");

function hashPassword(pw) {
  const salt = randomBytes(16);
  return salt.toString("hex") + ":" + scryptSync(pw, salt, 64).toString("hex");
}

function verifyPassword(pw, stored) {
  const [saltHex, hashHex] = String(stored).split(":");
  if (!saltHex || !hashHex) return false;
  const test = scryptSync(pw, Buffer.from(saltHex, "hex"), 64);
  const real = Buffer.from(hashHex, "hex");
  return test.length === real.length && timingSafeEqual(test, real);
}

const clampInt = (v, min, max) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : null;
};

function bearer(req) {
  const h = req.headers.get("authorization") || "";
  return h.startsWith("Bearer ") ? h.slice(7) : null;
}

// Tre "mapper" (stores) i Netlify Blobs:
//  users    – én post pr. bruger (nøgle = hash af email)
//  tokens   – login-tokens (nøgle = hash af token)
//  userdata – tests og sessioner pr. bruger
function stores() {
  const open = (name) => getStore({ name, consistency: "strong" });
  return { users: open("users"), tokens: open("tokens"), userdata: open("userdata") };
}

async function issueToken(s, userKey) {
  const token = randomBytes(32).toString("hex");
  await s.tokens.setJSON(sha(token), { userKey, createdAt: Date.now() });
  return token;
}

async function currentUser(req, s) {
  const token = bearer(req);
  if (!token) return null;
  const rec = await s.tokens.get(sha(token), { type: "json" });
  if (!rec) return null;
  if (Date.now() - rec.createdAt > TOKEN_MAX_AGE_MS) {
    await s.tokens.delete(sha(token));
    return null;
  }
  const user = await s.users.get(rec.userKey, { type: "json" });
  return user ? { key: rec.userKey, name: user.name, email: user.email } : null;
}

// Læs–ændr–skriv med konfliktbeskyttelse (prøver igen, hvis nogen nåede at gemme imellem)
async function mutate(store, key, change) {
  for (let i = 0; i < 4; i++) {
    const cur = await store.getWithMetadata(key, { type: "json" });
    const next = change(cur ? cur.data : { tests: [], workouts: [], links: {}, prefs: {} });
    const res = await store.setJSON(key, next, cur ? { onlyIfMatch: cur.etag } : { onlyIfNew: true });
    if (res.modified) return next;
  }
  throw new Error("Kunne ikke gemme på grund af en konflikt.");
}

export default async (req) => {
  const s = stores();
  const path = new URL(req.url).pathname.replace(/\/+$/, "");
  const method = req.method;
  let body = {};
  if (method === "POST") {
    try { body = await req.json(); } catch { body = {}; }
  }

  try {
    // ---------- Opret bruger ----------
    if (method === "POST" && path === "/api/register") {
      if (process.env.ALLOW_REGISTRATION === "false") {
        return json({ error: "Oprettelse af nye brugere er lukket." }, 403);
      }
      const name = String(body.name || "").trim().slice(0, 60);
      const email = String(body.email || "").trim().toLowerCase().slice(0, 200);
      const password = String(body.password || "");
      if (!name) return json({ error: "Skriv dit navn." }, 400);
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: "Ugyldig email." }, 400);
      if (password.length < 8) return json({ error: "Adgangskoden skal være mindst 8 tegn." }, 400);
      const userKey = sha(email);
      const res = await s.users.setJSON(
        userKey,
        { email, name, passwordHash: hashPassword(password), createdAt: new Date().toISOString() },
        { onlyIfNew: true }
      );
      if (!res.modified) return json({ error: "Der findes allerede en bruger med den email." }, 409);
      return json({ token: await issueToken(s, userKey) }, 201);
    }

    // ---------- Log ind ----------
    if (method === "POST" && path === "/api/login") {
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      const userKey = sha(email);
      const user = await s.users.get(userKey, { type: "json" });
      if (!user || !verifyPassword(password, user.passwordHash)) {
        return json({ error: "Forkert email eller adgangskode." }, 401);
      }
      return json({ token: await issueToken(s, userKey) });
    }

    // ---------- Alt herunder kræver login ----------
    const user = await currentUser(req, s);
    if (!user) return json({ error: "Ikke logget ind." }, 401);

    if (method === "POST" && path === "/api/logout") {
      await s.tokens.delete(sha(bearer(req)));
      return json({ ok: true });
    }

    // ---------- Hent alle brugerens data ----------
    if (method === "GET" && path === "/api/data") {
      const data = (await s.userdata.get(user.key, { type: "json" })) || { tests: [], workouts: [] };
      return json({
        user: { name: user.name, email: user.email },
        tests: data.tests || [],
        workouts: data.workouts || [],
        links: data.links || {},
        prefs: data.prefs || {},
      });
    }

    // ---------- Gem månedlig mobilitetstest ----------
    if (method === "POST" && path === "/api/test") {
      const scores = {};
      for (const k of TEST_KEYS) {
        const v = clampInt(body?.scores?.[k], 1, 5);
        if (v === null) return json({ error: "Ugyldige testresultater." }, 400);
        scores[k] = v;
      }
      await mutate(s.userdata, user.key, (d) => ({
        ...d,
        tests: [...d.tests, { scores, date: new Date().toISOString() }],
      }));
      return json({ ok: true }, 201);
    }

    // ---------- Gem session eller enkeltøvelse ----------
    if (method === "POST" && path === "/api/workout") {
      const duration = clampInt(body.duration, 0, 6 * 3600);
      const exercises = clampInt(body.exercises, 1, 200);
      const planned = body.plannedDuration == null ? null : clampInt(body.plannedDuration, 0, 240);
      const type = body.type === "single" ? "single" : "session";
      const areas = Array.isArray(body.areas) ? body.areas.slice(0, 20).map((a) => String(a).slice(0, 40)) : [];
      const exerciseName = body.exerciseName ? String(body.exerciseName).slice(0, 120) : null;
      if (duration === null || exercises === null) return json({ error: "Ugyldige data." }, 400);
      await mutate(s.userdata, user.key, (d) => ({
        ...d,
        workouts: [
          ...d.workouts,
          { date: new Date().toISOString(), duration, plannedDuration: planned, exercises, areas, type, exerciseName },
        ],
      }));
      return json({ ok: true }, 201);
    }

    // ---------- Eget billede-/video-link til en øvelse (tomt link = fjern) ----------
    if (method === "POST" && path === "/api/link") {
      const id = clampInt(body.exerciseId, 1, 5000);
      const url = String(body.url || "").trim();
      if (id === null) return json({ error: "Ugyldig øvelse." }, 400);
      if (url && !/^https?:\/\/\S{3,590}$/i.test(url)) return json({ error: "Linket skal starte med http:// eller https://" }, 400);
      await mutate(s.userdata, user.key, (d) => {
        const links = { ...(d.links || {}) };
        if (url) links[id] = url; else delete links[id];
        return { ...d, links };
      });
      return json({ ok: true });
    }

    // ---------- Valgt udstyr ----------
    if (method === "POST" && path === "/api/prefs") {
      const equipment = Array.isArray(body.equipment)
        ? [...new Set(body.equipment.map(String).filter((k) => EQUIPMENT_KEYS.includes(k)))]
        : [];
      await mutate(s.userdata, user.key, (d) => ({ ...d, prefs: { ...(d.prefs || {}), equipment } }));
      return json({ ok: true });
    }

    return json({ error: "Ikke fundet." }, 404);
  } catch (e) {
    console.error("API-fejl:", e);
    return json({ error: "Serverfejl. Prøv igen om lidt." }, 500);
  }
};
