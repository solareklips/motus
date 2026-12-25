export function scoreColor(s) { if (s >= 4) return "#4ECDC4"; if (s >= 2.5) return "#FFD93D"; return "#FF6B6B"; }

export function scoreLabel(s) { if (s >= 4) return "God"; if (s >= 2.5) return "Moderat"; return "Begrænset"; }

export const CATEGORY_LABELS = { hip_flexors:"Hoftebøjer", hamstrings:"Baglår", hip_rotators:"Hofte-rotation", thoracic:"Øvre ryg", shoulders:"Skuldre", ankles:"Ankler", squat_mobility:"Squat", lower_back:"Lænde", adductors:"Lyske", quadriceps:"Forlår", neck:"Nakke", lats:"Lats/Siden", glutes:"Balde", chest:"Bryst", wrists:"Håndled" };

export const CATEGORY_ICONS = { hip_flexors:"🦵", hamstrings:"🏃", hip_rotators:"🔄", thoracic:"🔙", shoulders:"💪", ankles:"🦶", squat_mobility:"🏋️", lower_back:"🌊", adductors:"🤸", quadriceps:"🦿", neck:"🦒", lats:"🌿", glutes:"🍑", chest:"🫀", wrists:"🤲" };

export const fmtTime = s => `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;

export const diffLabel = d => ["", "Begynder", "Øvet", "Avanceret"][d];

export const diffColor = d => ["", "#4ECDC4", "#FFD93D", "#FF6B6B"][d];

