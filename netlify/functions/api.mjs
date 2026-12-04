import { getDatabase } from "@netlify/database";
import { scryptSync, randomBytes, timingSafeEqual, createHash } from "node:crypto";

export const config = { path: "/api/*" };

const TEST_KEYS = ["hip_flexors", "hamstrings", "hip_rotators", "thoracic", "shoulders", "ankles", "squat_mobility", "lower_back"];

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

async function issueToken(db, userId) {
  const token = randomBytes(32).toString("hex");
  await db.sql`INSERT INTO auth_tokens (token_hash, user_id) VALUES (${sha(token)}, ${userId})`;
  return token;
}

function bearer(req) {
  const h = req.headers.get("authorization") || "";
  return h.startsWith("Bearer ") ? h.slice(7) : null;
}

async function currentUser(req, db) {
  const token = bearer(req);
  if (!token) return null;
  const rows = await db.sql`
    SELECT u.id, u.name, u.email
    FROM auth_tokens t JOIN users u ON u.id = t.user_id
    WHERE t.token_hash = ${sha(token)}`;
  return rows[0] || null;
}

const clampInt = (v, min, max) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : null;
};

export default async (req) => {
  const db = getDatabase();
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
      const existing = await db.sql`SELECT id FROM users WHERE email = ${email}`;
      if (existing.length) return json({ error: "Der findes allerede en bruger med den email." }, 409);
      const rows = await db.sql`
        INSERT INTO users (email, name, password_hash)
        VALUES (${email}, ${name}, ${hashPassword(password)})
        RETURNING id`;
      return json({ token: await issueToken(db, rows[0].id) }, 201);
    }

    // ---------- Log ind ----------
    if (method === "POST" && path === "/api/login") {
      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");
      const rows = await db.sql`SELECT id, password_hash FROM users WHERE email = ${email}`;
      if (!rows.length || !verifyPassword(password, rows[0].password_hash)) {
        return json({ error: "Forkert email eller adgangskode." }, 401);
      }
      return json({ token: await issueToken(db, rows[0].id) });
    }

    // ---------- Alt herunder kræver login ----------
    const user = await currentUser(req, db);
    if (!user) return json({ error: "Ikke logget ind." }, 401);

    if (method === "POST" && path === "/api/logout") {
      await db.sql`DELETE FROM auth_tokens WHERE token_hash = ${sha(bearer(req))}`;
      return json({ ok: true });
    }

    // ---------- Hent alle brugerens data ----------
    if (method === "GET" && path === "/api/data") {
      const tests = await db.sql`
        SELECT scores, taken_at FROM mobility_tests
        WHERE user_id = ${user.id} ORDER BY taken_at ASC`;
      const workouts = await db.sql`
        SELECT done_at, duration_sec, planned_min, exercise_count, areas, kind, exercise_name
        FROM workouts WHERE user_id = ${user.id} ORDER BY done_at ASC`;
      return json({
        user: { name: user.name, email: user.email },
        tests: tests.map((t) => ({ scores: t.scores, date: new Date(t.taken_at).toISOString() })),
        workouts: workouts.map((w) => ({
          date: new Date(w.done_at).toISOString(),
          duration: w.duration_sec,
          plannedDuration: w.planned_min,
          exercises: w.exercise_count,
          areas: w.areas,
          type: w.kind,
          exerciseName: w.exercise_name,
        })),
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
      await db.sql`
        INSERT INTO mobility_tests (user_id, scores)
        VALUES (${user.id}, ${JSON.stringify(scores)}::jsonb)`;
      return json({ ok: true }, 201);
    }

    // ---------- Gem session eller enkeltøvelse ----------
    if (method === "POST" && path === "/api/workout") {
      const duration = clampInt(body.duration, 0, 6 * 3600);
      const exercises = clampInt(body.exercises, 1, 200);
      const planned = body.plannedDuration == null ? null : clampInt(body.plannedDuration, 0, 240);
      const kind = body.type === "single" ? "single" : "session";
      const areas = Array.isArray(body.areas)
        ? body.areas.slice(0, 20).map((a) => String(a).slice(0, 40))
        : [];
      const exerciseName = body.exerciseName ? String(body.exerciseName).slice(0, 120) : null;
      if (duration === null || exercises === null) return json({ error: "Ugyldige data." }, 400);
      await db.sql`
        INSERT INTO workouts (user_id, duration_sec, planned_min, exercise_count, areas, kind, exercise_name)
        VALUES (${user.id}, ${duration}, ${planned}, ${exercises}, ${JSON.stringify(areas)}::jsonb, ${kind}, ${exerciseName})`;
      return json({ ok: true }, 201);
    }

    return json({ error: "Ikke fundet." }, 404);
  } catch (e) {
    console.error("API-fejl:", e);
    return json({ error: "Serverfejl. Prøv igen om lidt." }, 500);
  }
};
