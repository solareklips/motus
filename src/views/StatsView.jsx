import { CATEGORY_LABELS, scoreColor } from "../lib/labels.js";
import { computeDeepStats } from "../lib/stats.js";

export function StatsView({ user, stats, onBack }) {
  const s = stats;
  const history = user?.history || [];
  const deep = computeDeepStats(history);
  const scores = user?.mobilityScores;
  const tests = user?.tests || [];
  const firstTest = tests.length >= 2 ? tests[0] : null;
  const scoreEntries = scores ? Object.entries(scores).sort((a, b) => a[1] - b[1]) : [];
  const maxWeek = Math.max(1, ...deep.weeks.map(w => w.min));
  const areaEntries = Object.entries(deep.areaCount).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const maxArea = Math.max(1, ...areaEntries.map(([, c]) => c));
  const weakList = scores ? Object.entries(scores).filter(([, v]) => v < 3).map(([k]) => k) : [];
  const card = { background: "#161B22", borderRadius: "12px", padding: "16px", border: "1px solid #21262d", marginBottom: "16px" };
  const h3 = { color: "#e2e8f0", fontSize: "14px", fontWeight: "700", margin: "0 0 12px" };
  const cellColor = (c) => c.future ? "transparent" : c.sec === 0 ? "#1c2230" : `rgba(78,205,196,${Math.min(1, 0.3 + ((c.sec / 60) / 20) * 0.7)})`;
  const daysAgo = (t) => Math.floor((Date.now() - t) / 86400000);
  const tiles = [
    { val: s.totalMin, label: "Minutter totalt", color: "#4ECDC4", icon: "⏱️" },
    { val: s.total, label: "Sessioner totalt", color: "#FFD93D", icon: "🏃" },
    { val: s.streak, label: "Dages streak nu", color: "#FF6B6B", icon: "🔥" },
    { val: deep.longest, label: "Længste streak", color: "#F97316", icon: "🏆" },
    { val: deep.activeDays, label: "Dage du har strakt", color: "#A78BFA", icon: "📅" },
    { val: s.avgDur, label: "Gns. varighed (min)", color: "#38BDF8", icon: "📊" },
  ];

  return (
    <div style={{padding:"20px",maxWidth:"480px",margin:"0 auto"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"20px"}}>
        <button onClick={()=>onBack()} style={{background:"none",border:"none",color:"#64748b",cursor:"pointer",fontSize:"20px"}}>←</button>
        <h2 style={{color:"#e2e8f0",fontSize:"18px",fontWeight:"700",margin:0}}>Din statistik</h2>
        <div style={{width:"20px"}}/>
      </div>

      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"10px",marginBottom:"16px"}}>
        {tiles.map((item,i)=>(
          <div key={i} style={{background:"#161B22",borderRadius:"12px",padding:"14px 16px",border:"1px solid #21262d"}}>
            <div style={{fontSize:"16px",marginBottom:"2px"}}>{item.icon}</div>
            <div style={{color:item.color,fontSize:"26px",fontWeight:"800"}}>{item.val}</div>
            <div style={{color:"#64748b",fontSize:"12px"}}>{item.label}</div>
          </div>
        ))}
      </div>

      {history.length === 0 && (
        <div style={{...card,textAlign:"center",color:"#94a3b8",fontSize:"13px",lineHeight:1.5}}>
          Ingen sessioner endnu. Når du har strakt dig, dukker din aktivitet op her.
        </div>
      )}

      <div style={card}>
        <h3 style={h3}>Aktivitet – seneste 12 uger</h3>
        <div style={{display:"grid",gridTemplateRows:"repeat(7, auto)",gridAutoFlow:"column",gridAutoColumns:"1fr",gap:"3px"}}>
          {deep.cells.map(c => (
            <div key={c.key} title={c.sec ? c.key + ": " + Math.round(c.sec/60) + " min" : c.key}
              style={{aspectRatio:"1",borderRadius:"3px",background:cellColor(c)}}/>
          ))}
        </div>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:"10px",fontSize:"11px",color:"#64748b"}}>
          <span>Hver kolonne er en uge (man–søn)</span>
          <span style={{display:"flex",alignItems:"center",gap:"4px"}}>Mindre
            {[0,0.3,0.6,1].map((o,i)=><span key={i} style={{width:"10px",height:"10px",borderRadius:"2px",background:o===0?"#1c2230":`rgba(78,205,196,${o})`,display:"inline-block"}}/>)}
            Mere</span>
        </div>
      </div>

      <div style={card}>
        <h3 style={h3}>Minutter pr. uge</h3>
        <div style={{display:"flex",alignItems:"flex-end",gap:"6px",height:"110px"}}>
          {deep.weeks.map((w,i)=>(
            <div key={i} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"flex-end",height:"100%"}}>
              <div style={{color:"#94a3b8",fontSize:"10px",marginBottom:"2px"}}>{w.min > 0 ? w.min : ""}</div>
              <div style={{width:"100%",height:`${Math.max(w.min>0?6:2,(w.min/maxWeek)*80)}px`,background:w.min>0?"#4ECDC4":"#21262d",borderRadius:"4px 4px 0 0"}}/>
              <div style={{color:"#64748b",fontSize:"10px",marginTop:"4px"}}>{w.label}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={card}>
        <h3 style={h3}>Sessioner pr. periode</h3>
        {[{label:"Denne uge",val:s.week,max:7},{label:"Denne måned",val:s.month,max:30},{label:"Dette år",val:s.year,max:200}].map((p,i)=>(
          <div key={i} style={{marginBottom:"10px"}}>
            <div style={{display:"flex",justifyContent:"space-between",marginBottom:"4px"}}><span style={{color:"#94a3b8",fontSize:"13px"}}>{p.label}</span><span style={{color:"#4ECDC4",fontSize:"13px",fontWeight:"700"}}>{p.val}</span></div>
            <div style={{height:"6px",background:"#21262d",borderRadius:"3px"}}><div style={{height:"100%",background:"#4ECDC4",borderRadius:"3px",width:`${Math.min(100,(p.val/p.max)*100)}%`}}/></div>
          </div>
        ))}
      </div>

      {areaEntries.length > 0 && (
        <div style={card}>
          <h3 style={h3}>Mest trænede områder</h3>
          {areaEntries.map(([k,c])=>(
            <div key={k} style={{marginBottom:"10px"}}>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:"4px"}}><span style={{color:"#94a3b8",fontSize:"13px"}}>{CATEGORY_LABELS[k]||k}</span><span style={{color:"#e2e8f0",fontSize:"13px",fontWeight:"700"}}>{c}×</span></div>
              <div style={{height:"6px",background:"#21262d",borderRadius:"3px"}}><div style={{height:"100%",background:"#A78BFA",borderRadius:"3px",width:`${(c/maxArea)*100}%`}}/></div>
            </div>
          ))}
        </div>
      )}

      {weakList.length > 0 && (
        <div style={card}>
          <h3 style={h3}>Dine svage områder – sidst trænet</h3>
          {weakList.map(k=>{
            const t = deep.lastByArea[k];
            const d = t ? daysAgo(t) : null;
            const col = d === null ? "#FF6B6B" : d > 7 ? "#FF6B6B" : d >= 3 ? "#FFD93D" : "#4ECDC4";
            return (
              <div key={k} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"8px 0",borderBottom:"1px solid #21262d"}}>
                <span style={{color:"#e2e8f0",fontSize:"13px"}}>{CATEGORY_LABELS[k]||k}</span>
                <span style={{color:col,fontSize:"13px",fontWeight:"700"}}>{d === null ? "Aldrig trænet" : d === 0 ? "I dag" : d + (d === 1 ? " dag siden" : " dage siden")}</span>
              </div>
            );
          })}
        </div>
      )}

      {scoreEntries.length > 0 && (
        <div style={card}>
          <h3 style={h3}>Mobilitetsscore{firstTest ? " – ændring siden første test" : ""}</h3>
          {scoreEntries.map(([k,v])=>{
            const delta = firstTest ? v - (firstTest.scores[k] || 0) : 0;
            return (
              <div key={k} style={{marginBottom:"10px"}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:"4px"}}>
                  <span style={{color:"#94a3b8",fontSize:"13px"}}>{CATEGORY_LABELS[k]||k}</span>
                  <span style={{fontSize:"13px",fontWeight:"700",color:scoreColor(v)}}>{v}/5
                    {firstTest && delta !== 0 && <span style={{marginLeft:"8px",color:delta>0?"#4ECDC4":"#FF6B6B"}}>{delta>0?"▲ +":"▼ "}{delta}</span>}
                  </span>
                </div>
                <div style={{height:"6px",background:"#21262d",borderRadius:"3px"}}><div style={{height:"100%",background:scoreColor(v),borderRadius:"3px",width:`${(v/5)*100}%`,transition:"width 0.5s"}}/></div>
              </div>
            );
          })}
        </div>
      )}

      {s.recentSessions.length > 0 && (
        <div style={card}>
          <h3 style={h3}>Seneste sessioner</h3>
          {s.recentSessions.map((sess,i)=>(
            <div key={i} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"8px 0",borderBottom:i<s.recentSessions.length-1?"1px solid #21262d":"none"}}>
              <div>
                <div style={{color:"#e2e8f0",fontSize:"13px",fontWeight:"600"}}>
                  {new Date(sess.date).toLocaleDateString("da-DK",{weekday:"short",day:"numeric",month:"short"})}
                  {sess.type==="single" ? " — " + sess.exerciseName : ""}
                </div>
                <div style={{color:"#64748b",fontSize:"12px"}}>{sess.type==="single" ? "Enkelt øvelse" : `${sess.exercises} øvelser`}</div>
              </div>
              <div style={{color:"#4ECDC4",fontSize:"14px",fontWeight:"700"}}>{Math.max(1,Math.round((sess.duration||0)/60))} min</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
