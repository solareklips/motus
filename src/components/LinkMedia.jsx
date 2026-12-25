import { useState, useEffect } from "react";
import { ExerciseIllustration } from "./ExerciseIllustration.jsx";
import { isImageUrl, normalizeUrl, parseYouTube } from "../lib/links.js";

export function LinkMedia({ url, size }) {
  if (!/^https?:\/\//i.test(url || "")) return null;
  const yt = parseYouTube(url);
  if (yt) return (
    <iframe title="Video" width={size} height={Math.round(size * 0.62)} src={"https://www.youtube-nocookie.com/embed/" + yt}
      allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowFullScreen
      style={{border:0,borderRadius:12,maxWidth:"100%"}}/>
  );
  if (isImageUrl(url)) return <img src={url} alt="Øvelse" style={{width:size,maxWidth:"100%",borderRadius:12,background:"#f8fafc"}}/>;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer"
      style={{display:"block",width:size,maxWidth:"100%",boxSizing:"border-box",textAlign:"center",background:"#0D1117",border:"1px solid #4ECDC4",color:"#4ECDC4",borderRadius:12,padding:"28px 16px",fontSize:15,fontWeight:700,textDecoration:"none"}}>
      ▶ Åbn video/billede ↗
    </a>
  );
}

// Eget link har forrang, ellers automatisk foto, ellers ikonkort
export function ExerciseMedia({ exercise, link, size = 280, animated = true }) {
  if (link) return <LinkMedia url={link} size={size}/>;
  return <ExerciseIllustration exercise={exercise} size={size} animated={animated}/>;
}

export function LinkEditor({ link, onSave }) {
  const [open, setOpen] = useState(false);
  const [val, setVal] = useState(link || "");
  useEffect(() => { setVal(link || ""); }, [link]);
  const input = {width:"100%",background:"#0D1117",border:"1px solid #30363d",borderRadius:8,padding:"10px 12px",color:"#e2e8f0",fontSize:16,outline:"none",boxSizing:"border-box"};
  if (!open) return (
    <div style={{textAlign:"center",margin:"-4px 0 12px"}}>
      <button onClick={()=>setOpen(true)} style={{background:"none",border:"none",color:"#4ECDC4",fontSize:12,cursor:"pointer",textDecoration:"underline"}}>
        {link ? "Ændr eller fjern dit link" : "＋ Tilføj billede/video-link"}
      </button>
    </div>
  );
  return (
    <div style={{background:"#161B22",border:"1px solid #21262d",borderRadius:12,padding:14,marginBottom:14}}>
      <div style={{color:"#94a3b8",fontSize:12,marginBottom:8,lineHeight:1.4}}>Indsæt et link til et billede eller en video (YouTube, billedfil eller en hjemmeside).</div>
      <input value={val} onChange={e=>setVal(e.target.value)} placeholder="https://..." style={input} autoCapitalize="none" autoCorrect="off"/>
      <div style={{display:"flex",gap:8,marginTop:10}}>
        <button onClick={()=>{ onSave(normalizeUrl(val)); setOpen(false); }}
          style={{flex:2,background:"#4ECDC4",color:"#0D1117",border:"none",borderRadius:8,padding:10,fontSize:14,fontWeight:700,cursor:"pointer"}}>Gem</button>
        {link && <button onClick={()=>{ onSave(""); setOpen(false); }}
          style={{flex:1,background:"#161B22",color:"#FF6B6B",border:"1px solid #30363d",borderRadius:8,padding:10,fontSize:13,cursor:"pointer"}}>Fjern</button>}
        <button onClick={()=>{ setVal(link || ""); setOpen(false); }}
          style={{flex:1,background:"#161B22",color:"#64748b",border:"1px solid #30363d",borderRadius:8,padding:10,fontSize:13,cursor:"pointer"}}>Annuller</button>
      </div>
    </div>
  );
}

// Lille preview i listen: thumbnail fra din YouTube-video, dit billede, ellers automatisk foto, ellers neutral flise
export function ThumbMedia({ exercise, link, size = 64 }) {
  const [bad, setBad] = useState(false);
  if (link && /^https?:\/\//i.test(link) && !bad) {
    const yt = parseYouTube(link);
    const src = yt ? "https://img.youtube.com/vi/" + yt + "/mqdefault.jpg" : isImageUrl(link) ? link : null;
    if (src) return <img src={src} alt="" loading="lazy" onError={()=>setBad(true)} style={{width:size,height:size,objectFit:"cover",display:"block"}}/>;
    return <div style={{width:size,height:size,display:"flex",alignItems:"center",justifyContent:"center",color:"#A78BFA",fontSize:10,fontWeight:700}}>Link</div>;
  }
  return <ExerciseIllustration exercise={exercise} size={size} animated={false}/>;
}

