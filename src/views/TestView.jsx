import { PoseIllustration } from "../components/ExerciseIllustration.jsx";
import { MOBILITY_TESTS } from "../data/tests.js";

export function TestView({ step, answers, onAnswer, onBack }) {
  const test = MOBILITY_TESTS[step];
  if (!test) return null;
  return (
    <div style={{padding:"20px",maxWidth:"480px",margin:"0 auto"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"20px"}}>
        <button onClick={onBack} style={{background:"none",border:"none",color:"#64748b",cursor:"pointer",fontSize:"20px"}}>←</button>
        <div style={{flex:1,height:"4px",background:"#21262d",borderRadius:"2px",margin:"0 16px"}}>
          <div style={{height:"100%",background:"#4ECDC4",borderRadius:"2px",width:`${(step/MOBILITY_TESTS.length)*100}%`,transition:"width 0.3s"}}/>
        </div>
        <span style={{color:"#64748b",fontSize:"12px"}}>{step+1}/{MOBILITY_TESTS.length}</span>
      </div>

      <div style={{background:"#161B22",borderRadius:"16px",padding:"20px",marginBottom:"16px",border:"1px solid #21262d",textAlign:"center"}}>
        <div style={{display:"flex",justifyContent:"center",marginBottom:"12px"}}>
          <PoseIllustration type={test.illustration} size={170} animated={true} />
        </div>
        <h2 style={{color:"#4ECDC4",fontSize:"19px",fontWeight:"800",margin:"0 0 8px"}}>{test.icon} {test.name}</h2>
        <p style={{color:"#94a3b8",fontSize:"14px",lineHeight:"1.6",margin:0}}>{test.question}</p>
      </div>

      <div style={{display:"flex",flexDirection:"column",gap:"10px"}}>
        {test.options.map((opt,i)=>(
          <button key={i} onClick={()=>onAnswer(test.id, opt.score)}
            style={{background:answers[test.id]===opt.score?"rgba(78,205,196,0.15)":"#161B22",border:`1px solid ${answers[test.id]===opt.score?"#4ECDC4":"#21262d"}`,borderRadius:"12px",padding:"16px",color:"#e2e8f0",fontSize:"14px",cursor:"pointer",textAlign:"left",lineHeight:"1.4"}}>
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}
