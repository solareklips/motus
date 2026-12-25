import { EQUIPMENT } from "../lib/equipment.js";

export function EquipmentPicker({ selected, onChange }) {
  const set = new Set(selected);
  const toggle = (k) => onChange(set.has(k) ? selected.filter(x => x !== k) : [...selected, k]);
  return (
    <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
      {EQUIPMENT.map(e => (
        <button key={e.key} onClick={()=>toggle(e.key)}
          style={{background:set.has(e.key)?"#4ECDC4":"#0D1117",color:set.has(e.key)?"#0D1117":"#94a3b8",border:`1px solid ${set.has(e.key)?"#4ECDC4":"#30363d"}`,borderRadius:20,padding:"6px 12px",fontSize:13,fontWeight:set.has(e.key)?700:500,cursor:"pointer"}}>
          {set.has(e.key) ? "✓ " : ""}{e.label}
        </button>
      ))}
    </div>
  );
}

