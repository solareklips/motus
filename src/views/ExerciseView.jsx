import { useState } from "react";
import { ExerciseMedia, LinkEditor } from "../components/LinkMedia.jsx";
import { descriptionFor } from "../data/descriptions.js";
import { EQUIP_LABEL, findAlternatives, missingEquipment } from "../lib/equipment.js";
import { fmtTime } from "../lib/labels.js";
import { fedbCache, findPhotoMatch, isPhotoHidden, setPhotoHidden } from "../lib/photos.js";
import { SWITCH_SEC, buildPhases, usePhaseTimer } from "../lib/timer.js";

export const HOLD_CHOICES = [{ sec: 30, label: "30 sek" }, { sec: 60, label: "1 min" }, { sec: 120, label: "2 min" }, { sec: 180, label: "3 min" }];

export function loadHoldPref() {
  try { const v = parseInt(localStorage.getItem("ff_hold_pref"), 10); return HOLD_CHOICES.some(c => c.sec === v) ? v : 30; } catch (e) { return 30; }
}

export function SingleExerciseView({ exercise, onBack, onSave, have, link, onSaveLink, onOpenExercise }) {
  const desc = descriptionFor(exercise);
  const [hold, setHold] = useState(loadHoldPref);
  const phases = buildPhases(exercise, hold);
  const total = phases.reduce((a, p) => a + p.sec, 0);
  const t = usePhaseTimer(phases, exercise.id + "-" + hold);
  const [, forcePhoto] = useState(0);
  const missing = missingEquipment(exercise, have);
  const alts = missing.length ? findAlternatives(exercise, have, [], 3) : [];
  const r = 54, circ = 2 * Math.PI * r;
  const progress = 1 - t.remaining / t.phase.sec;

  const chooseHold = (sec) => { setHold(sec); try { localStorage.setItem("ff_hold_pref", String(sec)); } catch (e) {} };
  const finish = () => { t.pause(); if (t.elapsed > 0) onSave(t.elapsed); else onBack(); };
  const chip = {fontSize:12,padding:"4px 10px",borderRadius:20};

  return (
    <div style={{padding:"16px 20px",maxWidth:"480px",margin:"0 auto"}}>
      <div style={{display:"flex",alignItems:"center",gap:"12px",marginBottom:"16px"}}>
        <button onClick={()=>{ t.pause(); onBack(); }} style={{background:"none",border:"none",color:"#64748b",cursor:"pointer",fontSize:"20px",lineHeight:1}}>←</button>
        <h2 style={{color:"#e2e8f0",fontSize:"16px",fontWeight:"700",margin:0,flex:1,lineHeight:"1.3"}}>{exercise.name}</h2>
      </div>

      <div style={{background:"#161B22",borderRadius:"16px",padding:"18px",marginBottom:"14px",border:"1px solid #21262d",display:"flex",justifyContent:"center"}}>
        <ExerciseMedia exercise={exercise} link={link} size={290} animated={!t.done}/>
      </div>
      {!link && (isPhotoHidden(exercise.id) || (fedbCache && findPhotoMatch(exercise, fedbCache))) && (
        <div style={{textAlign:"center",margin:"-6px 0 12px"}}>
          <button onClick={()=>{ setPhotoHidden(exercise.id, !isPhotoHidden(exercise.id)); forcePhoto(n => n + 1); }}
            style={{background:"none",border:"none",color:"#64748b",fontSize:"12px",cursor:"pointer",textDecoration:"underline"}}>
            {isPhotoHidden(exercise.id) ? "Vis billede igen" : "Forkert billede? Skjul det"}
          </button>
        </div>
      )}
      <LinkEditor link={link} onSave={(u) => onSaveLink(exercise.id, u)}/>

      {missing.length > 0 && (
        <div style={{background:"rgba(245,158,11,0.1)",border:"1px solid rgba(245,158,11,0.4)",borderRadius:12,padding:"12px 14px",marginBottom:14}}>
          <div style={{color:"#f59e0b",fontSize:13,fontWeight:700,lineHeight:1.4}}>
            Kræver udstyr du ikke har valgt: {missing.map(k => EQUIP_LABEL[k]).join(", ")}
          </div>
          {alts.length > 0 && (
            <div style={{marginTop:10}}>
              <div style={{color:"#94a3b8",fontSize:12,marginBottom:6}}>Alternativer med dit udstyr:</div>
              <div style={{display:"flex",flexDirection:"column",gap:6}}>
                {alts.map(a => (
                  <button key={a.id} onClick={()=>onOpenExercise(a)}
                    style={{background:"#0D1117",border:"1px solid #30363d",borderRadius:8,padding:"9px 12px",color:"#e2e8f0",fontSize:13,textAlign:"left",cursor:"pointer"}}>
                    {a.name} <span style={{color:"#64748b"}}>· {a.eq.length ? a.eq.map(k => EQUIP_LABEL[k]).join(", ") : "uden udstyr"}</span> →
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div style={{background:"#161B22",borderRadius:"12px",padding:"14px 16px",marginBottom:"14px",border:"1px solid #21262d"}}>
        <div style={{display:"flex",flexWrap:"wrap",gap:6,marginBottom:10}}>
          {exercise.muscles.length === 0 && <span style={{...chip,background:"#1e2530",color:"#94a3b8"}}>Afspænding</span>}
          {exercise.muscles.map(m => <span key={m} style={{...chip,background:"rgba(78,205,196,0.1)",color:"#4ECDC4",border:"1px solid rgba(78,205,196,0.25)"}}>{m}</span>)}
        </div>
        <div style={{display:"flex",flexWrap:"wrap",gap:6,marginBottom:10}}>
          {exercise.eq.length === 0
            ? <span style={{...chip,background:"#1e2530",color:"#94a3b8"}}>Intet udstyr</span>
            : exercise.eq.map(k => <span key={k} style={{...chip,background:have.has(k)?"#1e2530":"rgba(245,158,11,0.12)",color:have.has(k)?"#94a3b8":"#f59e0b"}}>{EQUIP_LABEL[k]}</span>)}
        </div>
        <div style={{color:"#94a3b8",fontSize:12,margin:"2px 0 8px"}}>
          Hvor længe vil du lave øvelsen{exercise.twoSide ? " (pr. side)" : ""}?
        </div>
        <div style={{display:"flex",gap:6,marginBottom:10}}>
          {HOLD_CHOICES.map(c => (
            <button key={c.sec} onClick={()=>chooseHold(c.sec)} disabled={t.running}
              style={{flex:1,background:hold===c.sec?"#4ECDC4":"#0D1117",color:hold===c.sec?"#0D1117":"#94a3b8",border:`1px solid ${hold===c.sec?"#4ECDC4":"#30363d"}`,borderRadius:10,padding:"9px 0",fontSize:13,fontWeight:700,cursor:t.running?"not-allowed":"pointer",opacity:t.running&&hold!==c.sec?0.5:1}}>
              {c.label}
            </button>
          ))}
        </div>
        <div style={{color:"#64748b",fontSize:12,lineHeight:1.5}}>
          {exercise.twoSide
            ? `⇄ Begge sider, ${SWITCH_SEC} sek. til at skifte (i alt ${fmtTime(total)})`
            : `I alt ${fmtTime(total)}`}
        </div>
      </div>

      {desc && (
        <div style={{background:"#161B22",borderRadius:"12px",padding:"14px 16px",marginBottom:"14px",border:"1px solid #21262d"}}>
          <div style={{color:"#4ECDC4",fontSize:11,fontWeight:700,letterSpacing:"0.8px",marginBottom:6}}>SÅDAN GØR DU</div>
          <div style={{color:"#94a3b8",fontSize:13,lineHeight:1.6}}>{desc}</div>
          <div style={{color:"#475569",fontSize:11,marginTop:8}}>Udkast – sig til, hvis noget er forkert.</div>
        </div>
      )}

      <div style={{display:"flex",flexDirection:"column",alignItems:"center",padding:"12px 0 12px",position:"relative"}}>
        <div style={{color:t.phase.switching?"#FFD93D":"#4ECDC4",fontSize:14,fontWeight:700,marginBottom:6,letterSpacing:"0.3px"}}>
          {t.done ? "Færdig!" : t.phase.label}
        </div>
        <div style={{position:"relative",width:130,height:130}}>
          <svg width="130" height="130" style={{transform:"rotate(-90deg)"}}>
            <circle cx="65" cy="65" r={r} fill="none" stroke="#21262d" strokeWidth="8"/>
            <circle cx="65" cy="65" r={r} fill="none" stroke={t.phase.switching?"#FFD93D":"#4ECDC4"} strokeWidth="8"
              strokeDasharray={circ} strokeDashoffset={circ*(1-progress)} strokeLinecap="round"
              style={{transition:"stroke-dashoffset 1s linear"}}/>
          </svg>
          <div style={{position:"absolute",top:"50%",left:"50%",transform:"translate(-50%,-50%)",textAlign:"center"}}>
            <div style={{color:t.done?"#4ECDC4":"#e2e8f0",fontSize:"30px",fontWeight:"800",fontVariantNumeric:"tabular-nums",lineHeight:1}}>{fmtTime(t.remaining)}</div>
            <div style={{color:"#64748b",fontSize:"11px",marginTop:"2px"}}>{t.done ? "fuldført" : "tilbage"}</div>
          </div>
        </div>
      </div>

      {t.done ? (
        <div style={{textAlign:"center"}}>
          <div style={{fontSize:"28px",marginBottom:"8px"}}>✅</div>
          <p style={{color:"#4ECDC4",fontSize:"15px",fontWeight:"700",margin:"0 0 14px"}}>Øvelse fuldført!</p>
          <button onClick={()=>onSave(t.elapsed)} style={{width:"100%",background:"#4ECDC4",color:"#0D1117",border:"none",borderRadius:"12px",padding:"14px",fontSize:"15px",fontWeight:"800",cursor:"pointer"}}>
            Gem i historik →
          </button>
        </div>
      ) : (
        <div style={{display:"flex",gap:"10px"}}>
          <button onClick={()=> t.running ? t.pause() : t.start()}
            style={{flex:2,background:t.running?"#FF6B6B":"#4ECDC4",color:"#0D1117",border:"none",borderRadius:"12px",padding:"15px",fontSize:"16px",fontWeight:"800",cursor:"pointer"}}>
            {t.running ? "⏸ Pause" : t.elapsed > 0 ? "▶ Fortsæt" : "▶ Start timer"}
          </button>
          <button onClick={finish}
            style={{flex:1,background:"#161B22",color:"#64748b",border:"1px solid #30363d",borderRadius:"12px",padding:"15px",fontSize:"13px",fontWeight:"600",cursor:"pointer"}}>
            {t.elapsed > 0 ? "Afslut" : "Tilbage"}
          </button>
        </div>
      )}
    </div>
  );
}

