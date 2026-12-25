// ─────────────────────────────────────────────────────────────
// FOTO-ILLUSTRATIONER — Free Exercise DB (public domain / Unlicense)
// Henter strækøvelser med fotos fra GitHub, matcher dem mod appens
// øvelser og viser start/slut-foto i skiftende animation.
// ─────────────────────────────────────────────────────────────
export const FEDB_SOURCES = [
  { json: "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json",
    img:  "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/" },
  { json: "https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/dist/exercises.json",
    img:  "https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/" },
];

export let fedbPromise = null;

export let fedbError = "";

export let fedbSrc = 0;

export function loadFedb() {
  if (fedbPromise) return fedbPromise;
  fedbPromise = (async () => {
    try {
      const cached = localStorage.getItem("ff_fedb_v1");
      if (cached) return JSON.parse(cached);
    } catch (e) {}
    for (let i = 0; i < FEDB_SOURCES.length; i++) {
      try {
        const r = await fetch(FEDB_SOURCES[i].json);
        if (!r.ok) throw new Error("HTTP " + r.status);
        const all = await r.json();
        const list = all
          .filter(e => e.category === "stretching" && e.images && e.images.length)
          .map(e => ({ id: e.id, name: e.name, m: e.primaryMuscles || [], img: e.images }));
        if (!list.length) throw new Error("tom liste");
        fedbSrc = i;
        try { localStorage.setItem("ff_fedb_v1", JSON.stringify(list)); } catch (e) {}
        return list;
      } catch (e) {
        fedbError = String((e && e.message) || e);
      }
    }
    throw new Error(fedbError || "ukendt fejl");
  })().catch(() => { fedbPromise = null; return null; });
  return fedbPromise;
}

// Appens kategorier → muskelnavne i databasen
export const CAT_TO_MUSCLES = {
  hip_flexors: ["quadriceps", "glutes"], hamstrings: ["hamstrings"], hip_rotators: ["glutes"],
  thoracic: ["middle back", "lower back"], shoulders: ["shoulders", "traps"], ankles: ["calves"],
  squat_mobility: ["quadriceps", "adductors", "glutes"], lower_back: ["lower back"],
  adductors: ["adductors"], quadriceps: ["quadriceps"], neck: ["neck", "traps"],
  lats: ["lats"], glutes: ["glutes"], chest: ["chest"], wrists: ["forearms"],
};

// Danske ord → engelske søgeord
export const DA_EN = {
  knælende: "kneeling", hoftebøjer: "hip flexor", hofte: "hip", baglår: "hamstring", liggende: "lying",
  siddende: "seated", stående: "standing", nakke: "neck", skulder: "shoulder", bryst: "chest",
  læg: "calf", ankel: "ankle", lyske: "groin adductor", forlår: "quad", balde: "glute", lænde: "lower back",
  ryg: "back", håndled: "wrist", underarm: "forearm", væg: "wall", børnepose: "child pose", udfald: "lunge",
  fold: "fold", sommerfugl: "butterfly", kat: "cat", dørkarme: "doorway", rotation: "twist", drej: "twist",
  knæ: "knee", arm: "arm", ben: "leg", tricep: "triceps", overarm: "triceps",
};

export const STOP = new Set(["stretch","stræk","the","and","med","på","i","en","et","af","til","hold","pose","stand","position","banded","active","smash","theragun","mob","roll","rolling","band","bar","box","wall","ball","roller","stick","barbell","plate","rack","pipe","release","mobilization","circles","with","on"]);

export function tokensOf(str) {
  return (str || "").toLowerCase().replace(/[^a-zæøå0-9 ]/g, " ").split(/\s+/).filter(t => t && !STOP.has(t));
}

export function expandTokens(name) {
  const out = new Set();
  tokensOf(name).forEach(t => {
    out.add(t);
    if (DA_EN[t]) tokensOf(DA_EN[t]).forEach(x => out.add(x));
  });
  return out;
}

// Generiske ord (kropsdele/positioner) må ikke alene afgøre et match
export const GENERIC = new Set(["hip","leg","arm","back","lying","seated","standing","knee","shoulder","shoulders","chest",
  "neck","calf","ankle","lower","upper","foot","side","wall","floor","body","double","single","one","two","over",
  "across","up","down","raise","hand","hands","head","glute","quad","hamstring"]);

export let fedbCache = null; // sidst hentede fotoliste (bruges til at vise "skjul"-knappen kun når der er et foto)

export function findPhotoMatch(exercise, list) {
  if (!exercise || !list || !list.length) return null;
  const muscles = CAT_TO_MUSCLES[exercise.category] || [];
  const want = expandTokens(exercise.name);
  let best = null, bestScore = 0;
  for (const e of list) {
    if (!e.m.some(m => muscles.includes(m))) continue;
    const nameTokens = [...new Set(tokensOf(e.name))];
    const matched = new Set();
    want.forEach(t => {
      if (nameTokens.some(n => n === t || (t.length > 3 && n.startsWith(t)))) matched.add(t);
    });
    const distinct = [...matched].filter(t => !GENERIC.has(t)).length;
    const ok = distinct >= 1 || matched.size >= 3;
    if (!ok) continue;
    const score = distinct * 3 + matched.size;
    if (score > bestScore) { best = e; bestScore = score; }
  }
  // Intet sikkert navnematch → hellere intet foto end et forkert
  return best ? { entry: best, type: "exact" } : null;
}

// Skjul forkerte fotos (gemmes i denne browser)
export function hiddenPhotos() {
  try { return JSON.parse(localStorage.getItem("ff_photo_hidden") || "[]"); } catch (e) { return []; }
}

export function isPhotoHidden(id) { return hiddenPhotos().includes(id); }

export function setPhotoHidden(id, hide) {
  const set = new Set(hiddenPhotos());
  if (hide) set.add(id); else set.delete(id);
  try { localStorage.setItem("ff_photo_hidden", JSON.stringify([...set])); } catch (e) {}
}


// Bruges af ExerciseIllustration, når fotolisten er hentet (en importeret variabel kan ikke tildeles udefra)
export function setFedbCache(list) { fedbCache = list; }
