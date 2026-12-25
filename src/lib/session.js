import { EXERCISES_DB } from "../data/exercises.js";
import { canDo } from "./equipment.js";
import { GAP_SEC, SWITCH_SEC } from "./timer.js";

// Testens 8 områder -> dine 5 bevægemønstre (0 hofter, 1 ankler, 2 overhead, 3 skuldre, 4 bagkæde)
export const TEST_TO_GROUPS = {
  hip_flexors: [0], hip_rotators: [0], squat_mobility: [0, 1], ankles: [1],
  shoulders: [3, 2], thoracic: [2, 3], hamstrings: [4], lower_back: [4],
};

export function weaknessByGroup(scores) {
  const w = [0, 0, 0, 0, 0];
  Object.entries(scores || {}).forEach(([cat, s]) => {
    const weak = Math.max(0, Math.min(1, (5 - s) / 4));
    (TEST_TO_GROUPS[cat] || []).forEach(g => { w[g] = Math.max(w[g], weak); });
  });
  return w;
}

export function exerciseSeconds(ex, hold) { return ex.twoSide ? 2 * hold + SWITCH_SEC : hold; }

// Hvilke områder har brugeren trænet, og hvornår? (område = øvelsens hovedområde)
export function lastTrainedByArea(history) {
  const last = {};
  (history || []).forEach(h => (h.areas || []).forEach(a => {
    const t = new Date(h.date).getTime();
    if (!(a in last) || t > last[a]) last[a] = t;
  }));
  return last;
}

// 0 = nylig trænet, 1 = længe siden / aldrig. Uden historik: neutral (0.5)
export function recencyFor(cat, last, now, hasHistory) {
  if (!hasHistory) return 0.5;
  if (!(cat in last)) return 1;
  return Math.min(1, (now - last[cat]) / (14 * 86400000));
}

// Udvalget er vægtet tilfældigt (for variation), men HOLDTIDEN er fast ud fra to ting:
//  - rammer øvelsen et svagt bevægemønster (fra din test)?
//  - hvor længe er der gået, siden du sidst har trænet området?
// Højere score = længere hold: 30 / 45 / 60 / 90 sek. (ganges op i længere sessioner)
export function makeSession(duration, scores, have, history, rand = Math.random) {
  const total = duration * 60;
  const lenFactor = duration >= 20 ? 1.5 : duration >= 15 ? 1.25 : 1;
  const w = weaknessByGroup(scores);
  const last = lastTrainedByArea(history);
  const now = Date.now();
  const hasHistory = (history || []).length > 0;
  const base = EXERCISES_DB.filter(e => canDo(e, have)).map(e => ({
    e, need: e.groups.reduce((a, g, i) => a + g * w[i], 0), rec: recencyFor(e.category, last, now, hasHistory),
  }));
  const maxNeed = Math.max(0.0001, ...base.map(p => p.need));
  const pool = base.map(p => ({ ...p, pri: p.need / maxNeed, weight: 0.4 + p.need + 0.5 * p.rec }));
  const picked = [];
  let used = 0;
  while (pool.length && used < total * 0.9) {
    const sum = pool.reduce((a, p) => a + p.weight, 0);
    let r = rand() * sum, k = 0;
    for (; k < pool.length - 1; k++) { r -= pool[k].weight; if (r <= 0) break; }
    const { e, pri, rec } = pool.splice(k, 1)[0];
    const score = 0.65 * pri + 0.35 * rec;
    const tier = score < 0.25 ? 30 : score < 0.5 ? 45 : score < 0.75 ? 60 : 90;
    const hold = Math.round(tier * lenFactor / 5) * 5;
    const reason = score >= 0.5 ? (0.65 * pri >= 0.35 * rec ? "svagt område" : "længe siden du sidst trænede det") : "";
    const t = exerciseSeconds(e, hold) + GAP_SEC;
    if (used + t > total) { if (total - used < 30) break; continue; }
    picked.push({ ...e, holdTime: hold, mult: lenFactor, reason });
    used += t;
  }
  return picked;
}

