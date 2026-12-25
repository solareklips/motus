import { useState } from "react";
import { StretchStyleTag } from "../components/Styles.jsx";
import { API_TOKEN_KEY, api, userFromData } from "../lib/api.js";

export function AuthScreen({ onAuthed }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const inputStyle = {width:"100%",background:"#0D1117",border:"1px solid #30363d",borderRadius:"8px",padding:"11px 14px",color:"#e2e8f0",fontSize:"16px",outline:"none",boxSizing:"border-box"};
  const labelStyle = {color:"#94a3b8",fontSize:"13px",display:"block",marginBottom:"6px"};
  const ready = email && password && (mode === "login" || name);

  const submit = async () => {
    if (!ready || busy) return;
    setBusy(true); setError("");
    try {
      const r = await api(mode === "register" ? "/api/register" : "/api/login", { name, email, password });
      localStorage.setItem(API_TOKEN_KEY, r.token);
      const d = await api("/api/data");
      onAuthed(userFromData(d));
      return;
    } catch (e) {
      setError(e.message || "Noget gik galt.");
    }
    setBusy(false);
  };

  return (
    <div style={{minHeight:"100vh",background:"#0D1117",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:"24px",fontFamily:"'Inter',system-ui,sans-serif"}}>
      <StretchStyleTag />
      <div style={{textAlign:"center",marginBottom:"32px"}}>
        <div style={{fontSize:"48px",marginBottom:"12px"}}>🌿</div>
        <h1 style={{color:"#4ECDC4",fontSize:"32px",fontWeight:"800",margin:0,letterSpacing:"-1px"}}>FlexFlow</h1>
        <p style={{color:"#64748b",fontSize:"14px",marginTop:"8px"}}>Din personlige mobilitets-app</p>
      </div>
      <div style={{background:"#161B22",borderRadius:"16px",padding:"28px",width:"100%",maxWidth:"360px",border:"1px solid #21262d"}}>
        <h2 style={{color:"#e2e8f0",fontSize:"18px",fontWeight:"700",margin:"0 0 20px"}}>{mode === "login" ? "Log ind" : "Opret bruger"}</h2>
        {mode === "register" && (
          <div style={{marginBottom:"14px"}}>
            <label style={labelStyle}>Dit navn</label>
            <input value={name} onChange={e=>setName(e.target.value)} placeholder="f.eks. Kasper" autoComplete="name" style={inputStyle}/>
          </div>
        )}
        <div style={{marginBottom:"14px"}}>
          <label style={labelStyle}>Email</label>
          <input value={email} onChange={e=>setEmail(e.target.value)} placeholder="din@email.dk" type="email" autoComplete="email" style={inputStyle}/>
        </div>
        <div style={{marginBottom:"18px"}}>
          <label style={labelStyle}>Adgangskode{mode === "register" ? " (mindst 8 tegn)" : ""}</label>
          <input value={password} onChange={e=>setPassword(e.target.value)} type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            onKeyDown={e=>{ if (e.key === "Enter") submit(); }} style={inputStyle}/>
        </div>
        {error && <div style={{color:"#FF6B6B",fontSize:"13px",marginBottom:"14px",lineHeight:1.4}}>{error}</div>}
        <button onClick={submit} disabled={!ready || busy}
          style={{width:"100%",background:ready&&!busy?"#4ECDC4":"#30363d",color:ready&&!busy?"#0D1117":"#64748b",border:"none",borderRadius:"10px",padding:"13px",fontSize:"15px",fontWeight:"700",cursor:ready&&!busy?"pointer":"not-allowed"}}>
          {busy ? "Vent…" : mode === "login" ? "Log ind →" : "Opret og kom i gang →"}
        </button>
        <button onClick={()=>{ setMode(m => m === "login" ? "register" : "login"); setError(""); }}
          style={{width:"100%",background:"none",border:"none",color:"#4ECDC4",fontSize:"13px",cursor:"pointer",marginTop:"14px"}}>
          {mode === "login" ? "Ny her? Opret en bruger" : "Har du allerede en bruger? Log ind"}
        </button>
      </div>
    </div>
  );
}

