import { RadarChart } from "../components/RadarChart.jsx";
import { MOBILITY_TESTS } from "../data/tests.js";
import { pickTips } from "../data/tips.js";
import { scoreColor, scoreLabel } from "../lib/labels.js";

export function ProfileView({ user, onBack, onRetakeTest }) {
  const scores = user?.mobilityScores;
  const tests = user?.tests || [];
  const prevTest = tests.length >= 2 ? tests[tests.length - 2] : null;
  const firstTest = tests.length >= 2 ? tests[0] : null;
  const totalDelta = firstTest && scores ? Object.keys(scores).reduce((a, k) => a + (scores[k] - (firstTest.scores[k] || 0)), 0) : 0;
  const fmtD = (iso) => new Date(iso).toLocaleDateString("da-DK", { day: "numeric", month: "short" });
  const tips = pickTips(scores, Math.floor(Date.now() / 86400000));

  return (
    <div style={{padding:"20px",maxWidth:"480px",margin:"0 auto"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"20px"}}>
        <button onClick={()=>onBack()} style={{background:"none",border:"none",color:"#64748b",cursor:"pointer",fontSize:"20px"}}>←</button>
        <h2 style={{color:"#e2e8f0",fontSize:"18px",fontWeight:"700",margin:0}}>Din profil</h2>
        <div style={{width:"20px"}}/>
      </div>

      {scores && (
        <>
          <div style={{textAlign:"center",marginBottom:"20px"}}>
            <RadarChart scores={scores} compare={prevTest ? prevTest.scores : null} size={240} />
            {prevTest && (
              <div style={{display:"flex",justifyContent:"center",gap:"16px",marginTop:"6px",fontSize:"11px",color:"#94a3b8"}}>
                <span><span style={{color:"#4ECDC4"}}>━</span> Nu</span>
                <span><span style={{color:"#94a3b8"}}>┅</span> Forrige test ({fmtD(prevTest.date)})</span>
              </div>
            )}
            {firstTest && (
              <div style={{marginTop:"8px",fontSize:"13px",color: totalDelta > 0 ? "#4ECDC4" : totalDelta < 0 ? "#FF6B6B" : "#94a3b8",fontWeight:"600"}}>
                {totalDelta > 0 ? "▲ " + totalDelta + " point fremgang" : totalDelta < 0 ? "▼ " + Math.abs(totalDelta) + " point tilbage" : "Uændret"} siden din første test ({fmtD(firstTest.date)})
              </div>
            )}
          </div>
          <div style={{display:"flex",flexDirection:"column",gap:"8px",marginBottom:"20px"}}>
            {MOBILITY_TESTS.map(t=>(
              <div key={t.id} style={{background:"#161B22",borderRadius:"10px",padding:"12px 16px",border:"1px solid #21262d",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <div style={{display:"flex",alignItems:"center",gap:"10px"}}>
                  <span style={{fontSize:"16px"}}>{t.icon}</span>
                  <span style={{color:"#e2e8f0",fontSize:"14px",fontWeight:"600"}}>{t.name}</span>
                </div>
                <div style={{display:"flex",alignItems:"center",gap:"8px"}}>
                  <div style={{background:scoreColor(scores[t.id]),width:"8px",height:"8px",borderRadius:"50%"}}/>
                  <span style={{color:scoreColor(scores[t.id]),fontSize:"13px",fontWeight:"700"}}>{scoreLabel(scores[t.id])}</span>
                  {prevTest && scores[t.id] !== prevTest.scores[t.id] && (
                    <span style={{color: scores[t.id] > prevTest.scores[t.id] ? "#4ECDC4" : "#FF6B6B",fontSize:"12px",fontWeight:"700"}}>
                      {scores[t.id] > prevTest.scores[t.id] ? "▲ +" : "▼ "}{scores[t.id] - prevTest.scores[t.id]}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div style={{background:"linear-gradient(135deg,#1a2332,#162032)",borderRadius:"12px",padding:"16px",border:"1px solid rgba(78,205,196,0.3)",marginBottom:"20px"}}>
          <div style={{color:"#4ECDC4",fontSize:"13px",fontWeight:"700",marginBottom:"10px"}}>Dine tips</div>
          {tips.map((t) => (
            <div key={t.name} style={{marginBottom:"12px"}}>
              <div style={{color:"#e2e8f0",fontSize:"12px",fontWeight:"700",marginBottom:"3px"}}>{t.name}</div>
              <p style={{color:"#94a3b8",fontSize:"13px",lineHeight:"1.6",margin:0}}>{t.tip}</p>
            </div>
          ))}
        </div>

        <button onClick={onRetakeTest}
            style={{width:"100%",background:"#161B22",border:"1px solid #30363d",borderRadius:"10px",padding:"13px",color:"#94a3b8",fontSize:"14px",fontWeight:"600",cursor:"pointer"}}>
            Tag månedlig test igen
          </button>
        </>
      )}
    </div>
  );
}
