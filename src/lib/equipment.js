import { EXERCISES_DB } from "../data/exercises.js";

export const EQUIPMENT = [
  { key: "roller", label: "Foam roller" }, { key: "ball", label: "Massagebold" }, { key: "band", label: "Elastik" },
  { key: "stick", label: "Kæp" }, { key: "barbell", label: "Vægtstang" }, { key: "wall", label: "Væg" },
  { key: "box", label: "Kasse/bænk" }, { key: "rack", label: "Stativ" }, { key: "plate", label: "Vægtskive" },
  { key: "medicine_ball", label: "Medicinbold" }, { key: "massage_gun", label: "Massagepistol" },
];

export const EQUIP_LABEL = Object.fromEntries(EQUIPMENT.map(e => [e.key, e.label]));

export function haveSet(user) { return new Set((user && user.prefs && user.prefs.equipment) || []); }

export function missingEquipment(ex, have) { return ex.eq.filter(k => !have.has(k)); }

export function canDo(ex, have) { return missingEquipment(ex, have).length === 0; }

// Find lignende øvelser, man kan lave med det udstyr man har (muskler + bevægemønster + område)
export function findAlternatives(ex, have, excludeIds = [], n = 3) {
  const mine = new Set(ex.muscles);
  const out = [];
  for (const o of EXERCISES_DB) {
    if (o.id === ex.id || excludeIds.includes(o.id) || !canDo(o, have)) continue;
    const theirs = new Set(o.muscles);
    let inter = 0;
    mine.forEach(m => { if (theirs.has(m)) inter++; });
    const union = mine.size + theirs.size - inter;
    let sim = union ? inter / union : 0;
    if (o.category === ex.category) sim += 0.25;
    sim += 0.1 * ex.groups.reduce((a, g, i) => a + Math.min(g, o.groups[i]), 0) / 3;
    if (!!o.twoSide === !!ex.twoSide) sim += 0.05;
    if (inter > 0 || o.category === ex.category) out.push({ ex: o, sim });
  }
  return out.sort((a, b) => b.sim - a.sim).slice(0, n).map(x => x.ex);
}

