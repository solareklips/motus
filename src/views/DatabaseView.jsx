import { useState } from "react";
import { ThumbMedia } from "../components/LinkMedia.jsx";
import { EQUIP_LABEL, canDo } from "../lib/equipment.js";

export function DatabaseView({ exercises, have, links, onSelect }) {
  const [search, setSearch] = useState("");
  const [muscle, setMuscle] = useState("all");
  const [onlyMine, setOnlyMine] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  const counts = {};
  exercises.forEach(e => e.muscles.forEach(m => { counts[m] = (counts[m] || 0) + 1; }));
  const muscleList = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);

  const q = search.trim().toLowerCase();
  const filtered = exercises.filter(e => {
    if (onlyMine && !canDo(e, have)) return false;
    if (muscle !== "all" && !e.muscles.includes(muscle)) return false;
    if (!q) return true;
    return e.name.toLowerCase().includes(q) || e.muscles.some(m => m.toLowerCase().includes(q)) ||
      e.eq.some(k => EQUIP_LABEL[k].toLowerCase().includes(q));
  });
  const doable = exercises.filter(e => canDo(e, have)).length;
  const pill = (active) => ({background:active?"#4ECDC4":"#0D1117",color:active?"#0D1117":"#94a3b8",border:`1px solid ${active?"#4ECDC4":"#30363d"}`,borderRadius:20,padding:"4px 11px",fontSize:12,cursor:"pointer"});

  return (
    <div style={{padding:"16px 20px",maxWidth:"480px",margin:"0 auto"}}>
      <h2 style={{color:"#e2e8f0",fontSize:"18px",fontWeight:"700",margin:"0 0 4px"}}>Øvelsesdatabase</h2>
      <p style={{color:"#64748b",fontSize:12,margin:"0 0 12px"}}>Du kan lave {doable} af {exercises.length} øvelser med det udstyr, du har valgt.</p>

      <div style={{position:"relative",marginBottom:"10px"}}>
        <span style={{position:"absolute",left:"12px",top:"50%",transform:"translateY(-50%)",color:"#64748b",pointerEvents:"none"}}>🔍</span>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Søg øvelse, muskel eller udstyr..."
          style={{width:"100%",background:"#161B22",border:"1px solid #30363d",borderRadius:"10px",padding:"10px 12px 10px 36px",color:"#e2e8f0",fontSize:"16px",outline:"none",boxSizing:"border-box"}}/>
      </div>

      <div style={{display:"flex",gap:8,marginBottom:10,flexWrap:"wrap"}}>
        <button onClick={()=>setOnlyMine(true)} style={pill(onlyMine)}>Kun mit udstyr</button>
        <button onClick={()=>setOnlyMine(false)} style={pill(!onlyMine)}>Alle øvelser</button>
        <button onClick={()=>setShowFilters(f => !f)} style={{...pill(muscle !== "all"),marginLeft:"auto"}}>🎛 Muskel{muscle !== "all" ? `: ${muscle}` : ""}</button>
      </div>

      {showFilters && (
        <div style={{background:"#161B22",borderRadius:12,padding:12,border:"1px solid #21262d",marginBottom:12,display:"flex",flexWrap:"wrap",gap:6}}>
          <button onClick={()=>setMuscle("all")} style={pill(muscle === "all")}>Alle</button>
          {muscleList.map(m => <button key={m} onClick={()=>setMuscle(m)} style={pill(muscle === m)}>{m}</button>)}
        </div>
      )}

      <p style={{color:"#64748b",fontSize:"13px",margin:"0 0 10px"}}>{filtered.length} øvelser</p>

      <div style={{display:"flex",flexDirection:"column",gap:"8px",paddingBottom:"90px"}}>
        {filtered.map(ex => {
          const ok = canDo(ex, have);
          return (
            <button key={ex.id} onClick={()=>onSelect(ex)}
              style={{background:"#161B22",border:"1px solid #21262d",borderRadius:"12px",padding:"12px 14px",textAlign:"left",cursor:"pointer",display:"flex",gap:"12px",alignItems:"center",width:"100%",opacity:ok?1:0.6}}>
              <div style={{width:"64px",height:"64px",borderRadius:"10px",background:"#0D1117",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,overflow:"hidden"}}>
                <ThumbMedia exercise={ex} link={links && links[ex.id]} size={64}/>
              </div>
              <div style={{flex:1,minWidth:0}}>
                <div style={{color:"#e2e8f0",fontSize:"14px",fontWeight:"700",marginBottom:"3px",lineHeight:"1.3"}}>{ex.name}</div>
                <div style={{color:"#94a3b8",fontSize:"11px",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{ex.muscles.join(", ") || "Afspænding"}</div>
                <div style={{display:"flex",gap:6,flexWrap:"wrap",marginTop:4}}>
                  {ex.twoSide && <span style={{fontSize:10,color:"#4ECDC4"}}>⇄ begge sider</span>}
                  {ex.eq.map(k => <span key={k} style={{fontSize:10,color:have.has(k)?"#64748b":"#f59e0b"}}>{EQUIP_LABEL[k]}</span>)}
                  {links && links[ex.id] && <span style={{fontSize:10,color:"#A78BFA"}}>eget link</span>}
                </div>
              </div>
              <span style={{color:"#30363d",fontSize:"18px",flexShrink:0}}>›</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

