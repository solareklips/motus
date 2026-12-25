import { useState, useEffect, useRef } from "react";
import { EquipmentPicker } from "./components/EquipmentPicker.jsx";
import { ExerciseMedia } from "./components/LinkMedia.jsx";
import { RadarChart } from "./components/RadarChart.jsx";
import { StretchStyleTag } from "./components/Styles.jsx";
import { descriptionFor } from "./data/descriptions.js";
import { EXERCISES_DB } from "./data/exercises.js";
import { MOBILITY_TESTS } from "./data/tests.js";
import { API_TOKEN_KEY, api, userFromData } from "./lib/api.js";
import { EQUIP_LABEL, canDo, findAlternatives, haveSet } from "./lib/equipment.js";
import { isSoundOn, playBell, setSoundOn, unlockAudio } from "./lib/feedback.js";
import { CATEGORY_LABELS, fmtTime } from "./lib/labels.js";
import { fedbCache, findPhotoMatch, isPhotoHidden, setPhotoHidden } from "./lib/photos.js";
import { makeSession } from "./lib/session.js";
import { TEST_INTERVAL_DAYS } from "./lib/stats.js";
import { buildPhases, usePhaseTimer } from "./lib/timer.js";
import { AuthScreen } from "./views/AuthScreen.jsx";
import { DatabaseView } from "./views/DatabaseView.jsx";
import { SingleExerciseView } from "./views/ExerciseView.jsx";
import { ProfileView } from "./views/ProfileView.jsx";
import { StatsView } from "./views/StatsView.jsx";
import { TestView } from "./views/TestView.jsx";

export default function FlexFlowApp() {
  const [view, setView] = useState("register");
  const [user, setUser] = useState(null);
  const [testAnswers, setTestAnswers] = useState({});
  const [testStep, setTestStep] = useState(0);
  const [session, setSession] = useState(null);
  const [sessionIdx, setSessionIdx] = useState(0);
  const [eqOpen, setEqOpen] = useState(false);
  const eqTimer = useRef(null);
  const [sessionElapsed, setSessionElapsed] = useState(0);
  const [sessionDone, setSessionDone] = useState(false);
  const [selectedDuration, setSelectedDuration] = useState(10);
  const [booting, setBooting] = useState(true);
  const [soundOn, setSoundOnState] = useState(isSoundOn);
  const [, forcePhoto2] = useState(0);
  const lastTestPost = useRef({ key: "", t: 0 });
  const [selectedExercise, setSelectedExercise] = useState(null);
  const sessionTickRef = useRef(null);

  const saveUser = (u) => setUser(u);
  const saveToServer = (path, payload) =>
    api(path, payload).catch(() => alert("Kunne ikke gemme på serveren. Tjek din forbindelse."));
  const saveLink = (exerciseId, url) => {
    const links = { ...(user.links || {}) };
    if (url) links[exerciseId] = url; else delete links[exerciseId];
    setUser({ ...user, links });
    saveToServer("/api/link", { exerciseId, url });
  };
  const setEquipment = (equipment) => {
    setUser({ ...user, prefs: { ...(user.prefs || {}), equipment } });
    clearTimeout(eqTimer.current);   // send kun det seneste valg, når man er færdig med at trykke
    eqTimer.current = setTimeout(() => saveToServer("/api/prefs", { equipment }), 700);
  };
  const swapCurrent = () => {
    const cur = session[sessionIdx];
    const alt = findAlternatives(cur, haveSet(user), session.map(x => x.id), 1)[0];
    if (!alt) return;
    const mult = cur.mult || 1;
    const next = [...session];
    next[sessionIdx] = { ...alt, holdTime: cur.holdTime, mult, reason: cur.reason };
    setSession(next);
  };
  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setSoundOnState(next);
    if (next) { unlockAudio(); playBell(); }   // lille prøve, når lyden slås til
  };
  const logout = async () => {
    try { await api("/api/logout", {}); } catch (e) {}
    localStorage.removeItem(API_TOKEN_KEY);
    setUser(null);
    setView("home");
  };

  useEffect(() => {
    if (!localStorage.getItem(API_TOKEN_KEY)) { setBooting(false); return; }
    api("/api/data")
      .then(d => { setUser(userFromData(d)); setView("home"); })
      .catch(e => { if (e.status === 401) localStorage.removeItem(API_TOKEN_KEY); })
      .finally(() => setBooting(false));
  }, []);

  // Total session-stopur (tæller op, kører hele tiden under sessionen)
  useEffect(() => {
    if (view === "session" && !sessionDone) {
      sessionTickRef.current = setInterval(() => setSessionElapsed(t => t + 1), 1000);
    } else clearInterval(sessionTickRef.current);
    return () => clearInterval(sessionTickRef.current);
  }, [view, sessionDone]);

  // Timer for aktuel øvelse i sessionen (side 1 → skift → side 2, hvis øvelsen er på begge sider)
  const curEx = session ? session[sessionIdx] : null;
  const holdTimer = usePhaseTimer(
    curEx ? buildPhases(curEx, curEx.holdTime) : [{ label: "Hold", sec: 1 }],
    curEx ? curEx.id + "-" + sessionIdx : "none"
  );

  const buildSession = (duration, scores) => makeSession(duration, scores, haveSet(user), user.history);

  const completeSession = () => {
    clearInterval(sessionTickRef.current);
    setSessionDone(true);
    const log = {
      date: new Date().toISOString(),
      duration: sessionElapsed,
      plannedDuration: selectedDuration,
      exercises: session.length,
      areas: [...new Set(session.map(e => e.category))],
      type: "session"
    };
    saveUser({ ...user, history: [...(user.history || []), log] });
    saveToServer("/api/workout", log);
  };

  const completeTest = (answers) => {
    const scores = {};
    MOBILITY_TESTS.forEach(t => { scores[t.id] = answers[t.id] || 1; });
    // completeTest kaldes under visning – undgå dobbelt-gem af samme test
    const key = JSON.stringify(scores);
    const dup = lastTestPost.current.key === key && Date.now() - lastTestPost.current.t < 10000;
    if (!dup) {
      lastTestPost.current = { key, t: Date.now() };
      const date = new Date().toISOString();
      saveUser({ ...user, mobilityScores: scores, lastTest: date, tests: [...(user?.tests || []), { scores, date }], history: user?.history || [] });
      saveToServer("/api/test", { scores });
    }
    setView("profile");
  };

  const answerTest = (id, score) => {
    const next = { ...testAnswers, [id]: score };
    setTestAnswers(next);
    if (testStep + 1 >= MOBILITY_TESTS.length) completeTest(next);
    else setTestStep(s => s + 1);
  };

  const saveSingleExercise = (elapsedSec) => {
    const log = {
      date: new Date().toISOString(),
      duration: elapsedSec,
      exercises: 1,
      areas: [selectedExercise.category],
      type: "single",
      exerciseName: selectedExercise.name
    };
    saveUser({ ...user, history: [...(user.history || []), log] });
    saveToServer("/api/workout", log);
    setSelectedExercise(null);
  };

  const getStats = () => {
    const h = user?.history || [];
    const now = new Date();
    const week = h.filter(s => (now - new Date(s.date)) < 7*24*3600*1000);
    const month = h.filter(s => (now - new Date(s.date)) < 30*24*3600*1000);
    const year = h.filter(s => (now - new Date(s.date)) < 365*24*3600*1000);
    const totalSec = h.reduce((a,s) => a + (s.duration||0), 0);
    const streak = (() => {
      let s = 0;
      const today = new Date(); today.setHours(0,0,0,0);
      let day = new Date(today);
      while(true) {
        const has = h.some(x => {
          const d = new Date(x.date); d.setHours(0,0,0,0);
          return d.getTime() === day.getTime();
        });
        if (!has) break;
        s++; day.setDate(day.getDate()-1);
      }
      return s;
    })();
    const avgDur = h.length ? Math.round(h.reduce((a,s)=>a+(s.duration||0),0)/h.length/60) : 0;
    const favArea = (() => {
      const counts = {};
      h.forEach(s => (s.areas||[]).forEach(a => counts[a]=(counts[a]||0)+1));
      return Object.entries(counts).sort((a,b)=>b[1]-a[1])[0]?.[0] || "—";
    })();
    return { week: week.length, month: month.length, year: year.length, total: h.length,
      totalMin: Math.round(totalSec/60), streak, avgDur, favArea: CATEGORY_LABELS[favArea]||favArea,
      lastSession: h.length ? new Date(h[h.length-1].date) : null,
      recentSessions: h.slice(-7).reverse() };
  };
  if (booting) return (
    <div style={{minHeight:"100vh",background:"#0D1117",display:"flex",alignItems:"center",justifyContent:"center"}}>
      <StretchStyleTag />
      <div style={{width:30,height:30,border:"3px solid #21262d",borderTop:"3px solid #4ECDC4",borderRadius:"50%",animation:"ff-spin 0.8s linear infinite"}}/>
    </div>
  );
  if (!user) return <AuthScreen onAuthed={(u) => { setUser(u); setView("home"); }} />;
  if (selectedExercise) {
    return (
      <div style={{minHeight:"100vh",background:"#0D1117",fontFamily:"'Inter',system-ui,sans-serif",maxWidth:"500px",margin:"0 auto"}}>
        <StretchStyleTag />
        <SingleExerciseView
          key={selectedExercise.id}
          exercise={selectedExercise}
          onBack={()=>setSelectedExercise(null)}
          onSave={saveSingleExercise}
          have={haveSet(user)}
          link={(user.links || {})[selectedExercise.id]}
          onSaveLink={saveLink}
          onOpenExercise={(ex)=>setSelectedExercise(ex)}
        />
      </div>
    );
  }
  const eq = (user.prefs && user.prefs.equipment) || [];
  const have = haveSet(user);
  const HomeView = () => {
    const scores = user?.mobilityScores;
    const weakAreas = scores ? Object.entries(scores).filter(([,v])=>v<3).length : 0;
    const lastS = user?.history?.length ? new Date(user.history[user.history.length-1].date) : null;
    const daysSince = lastS ? Math.floor((new Date()-lastS)/86400000) : null;
    const S = getStats();
    const daysSinceTest = user?.lastTest ? Math.floor((Date.now() - new Date(user.lastTest)) / 86400000) : null;

    return (
      <div>
        <div style={{padding:"24px 20px 8px"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
            <div>
              <p style={{color:"#64748b",fontSize:"13px",margin:0}}>God {new Date().getHours()<12?"morgen":new Date().getHours()<18?"eftermiddag":"aften"},</p>
              <h2 style={{color:"#e2e8f0",fontSize:"22px",fontWeight:"800",margin:"2px 0 0",letterSpacing:"-0.5px"}}>{user.name} 🌿</h2>
            </div>
            <div style={{display:"flex",gap:"8px"}}>
              <button onClick={()=>setView("stats")} style={{background:"#161B22",border:"1px solid #21262d",borderRadius:"10px",padding:"8px 12px",color:"#64748b",cursor:"pointer",fontSize:"18px"}}>📊</button>
              <button onClick={toggleSound} style={{background:"#161B22",border:"1px solid #21262d",borderRadius:"10px",padding:"8px 12px",color:soundOn?"#4ECDC4":"#64748b",cursor:"pointer",fontSize:"12px"}}>{soundOn ? "Lyd: til" : "Lyd: fra"}</button>
              <button onClick={logout} style={{background:"#161B22",border:"1px solid #21262d",borderRadius:"10px",padding:"8px 12px",color:"#64748b",cursor:"pointer",fontSize:"12px"}}>Log ud</button>
            </div>
          </div>
        </div>

        <div style={{padding:"16px 20px",display:"grid",gridTemplateColumns:"1fr 1fr",gap:"10px"}}>
          <div style={{background:"#161B22",borderRadius:"12px",padding:"16px",border:"1px solid #21262d"}}>
            <div style={{fontSize:"20px"}}>🔥</div>
            <div style={{color:"#4ECDC4",fontSize:"22px",fontWeight:"800",marginTop:"4px"}}>{S.streak}</div>
            <div style={{color:"#64748b",fontSize:"12px"}}>dages streak</div>
          </div>
          <div style={{background:"#161B22",borderRadius:"12px",padding:"16px",border:"1px solid #21262d"}}>
            <div style={{fontSize:"20px"}}>⏱️</div>
            <div style={{color:"#FFD93D",fontSize:"22px",fontWeight:"800",marginTop:"4px"}}>{S.totalMin}</div>
            <div style={{color:"#64748b",fontSize:"12px"}}>min. totalt</div>
          </div>
          <div style={{background:"#161B22",borderRadius:"12px",padding:"16px",border:"1px solid #21262d"}}>
            <div style={{fontSize:"20px"}}>📅</div>
            <div style={{color:"#e2e8f0",fontSize:"22px",fontWeight:"800",marginTop:"4px"}}>{S.week}</div>
            <div style={{color:"#64748b",fontSize:"12px"}}>sessions denne uge</div>
          </div>
          <div style={{background:"#161B22",borderRadius:"12px",padding:"16px",border:"1px solid #21262d"}}>
            <div style={{fontSize:"20px"}}>🎯</div>
            <div style={{color:weakAreas>0?"#FF6B6B":"#4ECDC4",fontSize:"22px",fontWeight:"800",marginTop:"4px"}}>{weakAreas}</div>
            <div style={{color:"#64748b",fontSize:"12px"}}>svage områder</div>
          </div>
        </div>

        {scores && daysSinceTest !== null && daysSinceTest >= TEST_INTERVAL_DAYS && (
          <div style={{padding:"0 20px 12px"}}>
            <div style={{background:"rgba(255,217,61,0.1)",border:"1px solid rgba(255,217,61,0.4)",borderRadius:"12px",padding:"14px 16px",display:"flex",gap:"12px",alignItems:"center"}}>
              <span style={{fontSize:"22px"}}>📅</span>
              <div style={{flex:1}}>
                <div style={{color:"#FFD93D",fontSize:"14px",fontWeight:"700"}}>Tid til månedens test</div>
                <div style={{color:"#94a3b8",fontSize:"12px",marginTop:"2px"}}>Der er gået {daysSinceTest} dage siden din sidste test.</div>
              </div>
              <button onClick={()=>{setTestStep(0);setTestAnswers({});setView("test");}}
                style={{background:"#FFD93D",color:"#0D1117",border:"none",borderRadius:"8px",padding:"8px 14px",fontSize:"13px",fontWeight:"700",cursor:"pointer"}}>Start</button>
            </div>
          </div>
        )}
        {scores ? (
          <div style={{padding:"0 20px 16px"}}>
            <div style={{background:"#161B22",borderRadius:"16px",padding:"20px",border:"1px solid #21262d",textAlign:"center"}}>
              <h3 style={{color:"#e2e8f0",fontSize:"15px",fontWeight:"700",margin:"0 0 12px"}}>Din mobilitetsprofil</h3>
              <div style={{display:"flex",justifyContent:"center"}}>
                <RadarChart scores={scores} size={220} />
              </div>
              <button onClick={()=>{setTestStep(0);setTestAnswers({});setView("test");}}
                style={{background:"transparent",border:"1px solid #30363d",borderRadius:"8px",padding:"8px 16px",color:"#94a3b8",fontSize:"12px",cursor:"pointer",marginTop:"8px"}}>
                Tag test igen (månedlig)
              </button>
              {daysSinceTest !== null && daysSinceTest < TEST_INTERVAL_DAYS && (
                <div style={{color:"#64748b",fontSize:"11px",marginTop:"8px"}}>Næste månedlige test om {TEST_INTERVAL_DAYS - daysSinceTest} dage</div>
              )}
            </div>
          </div>
        ) : (
          <div style={{padding:"0 20px 16px"}}>
            <div style={{background:"linear-gradient(135deg,#1a2332,#162032)",borderRadius:"16px",padding:"24px",border:"1px solid rgba(78,205,196,0.4)"}}>
              <div style={{fontSize:"32px",textAlign:"center",marginBottom:"12px"}}>🎯</div>
              <h3 style={{color:"#4ECDC4",fontSize:"16px",fontWeight:"700",textAlign:"center",margin:"0 0 8px"}}>Tag din mobilitetstest</h3>
              <p style={{color:"#64748b",fontSize:"13px",textAlign:"center",margin:"0 0 16px",lineHeight:"1.5"}}>Find dine svage sider og få skræddersyede strækøvelser</p>
              <button onClick={()=>{setTestStep(0);setTestAnswers({});setView("test");}}
                style={{width:"100%",background:"#4ECDC4",color:"#0D1117",border:"none",borderRadius:"10px",padding:"13px",fontSize:"15px",fontWeight:"700",cursor:"pointer"}}>
                Start test →
              </button>
            </div>
          </div>
        )}

        {scores && (
          <div style={{padding:"0 20px 20px"}}>
            <h3 style={{color:"#e2e8f0",fontSize:"15px",fontWeight:"700",margin:"0 0 12px"}}>Start session</h3>
            <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:"8px",marginBottom:"16px"}}>
              {[5,10,15,20].map(d=>(
                <button key={d} onClick={()=>setSelectedDuration(d)}
                  style={{background:selectedDuration===d?"#4ECDC4":"#161B22",color:selectedDuration===d?"#0D1117":"#64748b",border:`1px solid ${selectedDuration===d?"#4ECDC4":"#21262d"}`,borderRadius:"10px",padding:"10px 0",fontSize:"14px",fontWeight:"700",cursor:"pointer"}}>
                  {d} min
                </button>
              ))}
            </div>
            <div style={{background:"#161B22",border:"1px solid #21262d",borderRadius:12,padding:"12px 14px",marginBottom:14}}>
              <button onClick={()=>setEqOpen(o => !o)} style={{background:"none",border:"none",width:"100%",textAlign:"left",color:"#e2e8f0",fontSize:13,cursor:"pointer",padding:0,lineHeight:1.5}}>
                🎒 Udstyr: <span style={{color:"#4ECDC4"}}>{eq.length ? eq.map(k => EQUIP_LABEL[k]).join(", ") : "intet – kun øvelser uden udstyr"}</span>{" "}
                <span style={{color:"#64748b"}}>{eqOpen ? "▲" : "✎ ændr"}</span>
              </button>
              {eqOpen && <div style={{marginTop:12}}><EquipmentPicker selected={eq} onChange={setEquipment}/></div>}
              <div style={{color:"#64748b",fontSize:11,marginTop:8}}>{EXERCISES_DB.filter(e => canDo(e, have)).length} af {EXERCISES_DB.length} øvelser passer til dit udstyr</div>
            </div>
            <button onClick={()=>{
              const s = buildSession(selectedDuration, user.mobilityScores);
              if (!s.length) { alert("Ingen øvelser passer til dit udstyr og din tid."); return; }
              setSession(s); setSessionIdx(0); setSessionElapsed(0); setSessionDone(false); setView("session");
            }} style={{width:"100%",background:"linear-gradient(135deg,#4ECDC4,#26a69a)",color:"#0D1117",border:"none",borderRadius:"12px",padding:"16px",fontSize:"16px",fontWeight:"800",cursor:"pointer",letterSpacing:"-0.3px"}}>
              Start {selectedDuration} min session 🏃
            </button>
          </div>
        )}

        <div style={{padding:"0 20px 20px"}}>
          <button onClick={()=>setView("database")} style={{width:"100%",background:"#161B22",border:"1px solid #21262d",borderRadius:"12px",padding:"14px",color:"#94a3b8",fontSize:"14px",fontWeight:"600",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:"8px"}}>
            📖 Gennemse øvelsesdatabase
          </button>
        </div>

        {daysSince !== null && (
          <div style={{padding:"0 20px 20px"}}>
            <div style={{background:"#161B22",borderRadius:"10px",padding:"12px 16px",border:"1px solid #21262d",display:"flex",alignItems:"center",gap:"10px"}}>
              <span style={{fontSize:"18px"}}>⏰</span>
              <span style={{color:"#64748b",fontSize:"13px"}}>Sidst aktiv: {daysSince===0?"i dag":daysSince===1?"i går":`${daysSince} dage siden`}</span>
            </div>
          </div>
        )}
      </div>
    );
  };
  const SessionView = () => {
    if (!session || sessionDone) {
      if (sessionDone) return (
        <div style={{padding:"40px 20px",textAlign:"center",maxWidth:"400px",margin:"0 auto"}}>
          <div style={{fontSize:"60px",marginBottom:"16px"}}>🎉</div>
          <h2 style={{color:"#4ECDC4",fontSize:"24px",fontWeight:"800",margin:"0 0 8px"}}>Godt klaret!</h2>
          <p style={{color:"#94a3b8",fontSize:"15px",margin:"0 0 24px"}}>Du strakte dig i {fmtTime(sessionElapsed)} — fantastisk arbejde!</p>
          <div style={{background:"#161B22",borderRadius:"12px",padding:"20px",border:"1px solid #21262d",marginBottom:"24px",display:"grid",gridTemplateColumns:"1fr 1fr",gap:"16px",textAlign:"left"}}>
            <div>
              <div style={{color:"#64748b",fontSize:"12px"}}>Varighed</div>
              <div style={{color:"#4ECDC4",fontSize:"20px",fontWeight:"800"}}>{fmtTime(sessionElapsed)}</div>
            </div>
            <div>
              <div style={{color:"#64748b",fontSize:"12px"}}>Øvelser</div>
              <div style={{color:"#FFD93D",fontSize:"20px",fontWeight:"800"}}>{session.length}</div>
            </div>
          </div>
          <button onClick={()=>setView("home")} style={{width:"100%",background:"#4ECDC4",color:"#0D1117",border:"none",borderRadius:"12px",padding:"16px",fontSize:"16px",fontWeight:"800",cursor:"pointer"}}>
            Tilbage til hjem
          </button>
        </div>
      );
      return null;
    }

    const ex = session[sessionIdx];
    const progress = (sessionIdx / session.length) * 100;
    const T = holdTimer;
    const r = 46, circ = 2 * Math.PI * r;
    const phaseProgress = 1 - T.remaining / T.phase.sec;
    const link = (user.links || {})[ex.id];
    const haveNow = haveSet(user);
    const canSwap = T.elapsed === 0 && findAlternatives(ex, haveNow, session.map(x => x.id), 1).length > 0;

    return (
      <div style={{maxWidth:"480px",margin:"0 auto"}}>
        <div style={{padding:"16px 20px",display:"flex",justifyContent:"space-between",alignItems:"center",borderBottom:"1px solid #21262d"}}>
          <button onClick={()=>setView("home")} style={{background:"none",border:"none",color:"#64748b",cursor:"pointer",fontSize:"13px"}}>Afslut</button>
          <div style={{color:"#4ECDC4",fontSize:"18px",fontWeight:"800",fontVariantNumeric:"tabular-nums"}}>{fmtTime(sessionElapsed)}</div>
          <div style={{color:"#64748b",fontSize:"12px"}}>{sessionIdx+1}/{session.length}</div>
        </div>

        <div style={{height:"3px",background:"#21262d"}}>
          <div style={{height:"100%",background:"linear-gradient(90deg,#4ECDC4,#26a69a)",width:`${progress}%`,transition:"width 0.5s"}}/>
        </div>

        <div style={{padding:"20px"}}>
          <div style={{background:"#161B22",borderRadius:"16px",padding:"20px",marginBottom:"16px",display:"flex",flexDirection:"column",alignItems:"center",border:"1px solid #21262d"}}>
            <ExerciseMedia exercise={ex} link={link} size={280} animated={!T.done}/>
            {!link && (isPhotoHidden(ex.id) || (fedbCache && findPhotoMatch(ex, fedbCache))) && <button onClick={()=>{ setPhotoHidden(ex.id, !isPhotoHidden(ex.id)); forcePhoto2(n=>n+1); }}
              style={{background:"none",border:"none",color:"#64748b",fontSize:"11px",cursor:"pointer",textDecoration:"underline",marginTop:"6px"}}>
              {isPhotoHidden(ex.id) ? "Vis billede igen" : "Forkert billede? Skjul det"}
            </button>}
            <h2 style={{color:"#e2e8f0",fontSize:"17px",fontWeight:"800",margin:"10px 0 4px",textAlign:"center"}}>{ex.name}</h2>
            <div style={{color:"#64748b",fontSize:12,marginBottom:8,textAlign:"center"}}>
              {ex.holdTime} sek{ex.twoSide ? " pr. side" : ""}
              {ex.reason ? <span style={{color:"#FFD93D"}}> · længere hold: {ex.reason}</span> : null}
            </div>
            <div style={{display:"flex",gap:"6px",flexWrap:"wrap",justifyContent:"center"}}>
              {ex.muscles.map(m=>(
                <span key={m} style={{background:"rgba(78,205,196,0.1)",color:"#4ECDC4",fontSize:"11px",padding:"3px 8px",borderRadius:"20px",border:"1px solid rgba(78,205,196,0.2)"}}>{m}</span>
              ))}
              {ex.eq.map(k=>(
                <span key={k} style={{background:"#1e2530",color:"#94a3b8",fontSize:"11px",padding:"3px 8px",borderRadius:"20px"}}>{EQUIP_LABEL[k]}</span>
              ))}
            </div>
            {descriptionFor(ex) && <div style={{color:"#94a3b8",fontSize:12,lineHeight:1.5,marginTop:10,textAlign:"left"}}>{descriptionFor(ex)}</div>}
            {canSwap && (
              <button onClick={swapCurrent} style={{background:"none",border:"none",color:"#64748b",fontSize:"12px",cursor:"pointer",textDecoration:"underline",marginTop:10}}>
                Byt til en anden øvelse
              </button>
            )}
          </div>

          <div style={{display:"flex",flexDirection:"column",alignItems:"center",padding:"4px 0 18px"}}>
            <div style={{color:T.phase.switching?"#FFD93D":"#4ECDC4",fontSize:14,fontWeight:700,marginBottom:6}}>
              {T.done ? "Færdig!" : T.phase.label}
            </div>
            <div style={{position:"relative",width:120,height:120}}>
              <svg width="120" height="120" style={{transform:"rotate(-90deg)"}}>
                <circle cx="60" cy="60" r={r} fill="none" stroke="#21262d" strokeWidth="7"/>
                <circle cx="60" cy="60" r={r} fill="none" stroke={T.phase.switching?"#FFD93D":"#4ECDC4"} strokeWidth="7"
                  strokeDasharray={circ} strokeDashoffset={circ*(1-phaseProgress)} strokeLinecap="round"
                  style={{transition:"stroke-dashoffset 1s linear"}}/>
              </svg>
              <div style={{position:"absolute",top:"50%",left:"50%",transform:"translate(-50%,-50%)",textAlign:"center"}}>
                <div style={{color:T.done?"#4ECDC4":"#e2e8f0",fontSize:"26px",fontWeight:"800",fontVariantNumeric:"tabular-nums",lineHeight:1}}>{T.remaining}s</div>
                <div style={{color:"#64748b",fontSize:"10px",marginTop:"2px"}}>{T.done?"færdig!":(ex.twoSide ? "pr. side" : "hold tid")}</div>
              </div>
            </div>
          </div>

          <div style={{display:"flex",gap:"10px"}}>
            {!T.done && (
              <button onClick={()=> T.running ? T.pause() : T.start()}
                style={{flex:1,background:T.running?"#FF6B6B":"#4ECDC4",color:"#0D1117",border:"none",borderRadius:"12px",padding:"16px",fontSize:"16px",fontWeight:"800",cursor:"pointer"}}>
                {T.running ? "⏸ Pause" : T.elapsed > 0 ? "▶ Fortsæt" : "▶ Start"}
              </button>
            )}
            <button onClick={()=>{
              if(sessionIdx+1>=session.length) completeSession();
              else setSessionIdx(i=>i+1);
            }} disabled={!T.done}
              style={{flex:1,background: T.done ? "#4ECDC4" : "#161B22",color: T.done ? "#0D1117" : "#64748b",border:"1px solid #30363d",borderRadius:"12px",padding:"16px",fontSize:"16px",fontWeight:"700",cursor: T.done ? "pointer" : "not-allowed",opacity: T.done ? 1 : 0.5}}>
              {T.done ? (sessionIdx+1>=session.length ? "Afslut ✓" : "Næste →") : "Vent til timer er færdig"}
            </button>
          </div>

          {sessionIdx+1 < session.length && (
            <div style={{marginTop:"12px",padding:"10px 14px",background:"#0D1117",borderRadius:"8px",border:"1px solid #21262d"}}>
              <span style={{color:"#64748b",fontSize:"12px"}}>Næste: </span>
              <span style={{color:"#94a3b8",fontSize:"12px"}}>{session[sessionIdx+1].name}</span>
            </div>
          )}
        </div>
      </div>
    );
  };
  return (
    <div style={{minHeight:"100vh",background:"#0D1117",fontFamily:"'Inter',system-ui,sans-serif",maxWidth:"500px",margin:"0 auto",position:"relative"}}>
      <StretchStyleTag />
      <div style={{paddingBottom:"80px"}}>
        {view === "home" && HomeView()}
        {view === "test" && <TestView step={testStep} answers={testAnswers} onAnswer={answerTest} onBack={()=>setView("home")} />}
        {view === "profile" && <ProfileView user={user} onBack={()=>setView("home")} onRetakeTest={()=>{setTestStep(0);setTestAnswers({});setView("test");}} />}
        {view === "session" && SessionView()}
        {view === "stats" && <StatsView user={user} stats={getStats()} onBack={()=>setView("home")} />}
        {view === "database" && (
          <DatabaseView
            exercises={EXERCISES_DB}
            have={have}
            links={user.links || {}}
            onSelect={(ex)=>setSelectedExercise(ex)}
          />
        )}
      </div>

      {!["test","session"].includes(view) && (
        <div style={{position:"fixed",bottom:0,left:"50%",transform:"translateX(-50%)",width:"100%",maxWidth:"500px",background:"#161B22",borderTop:"1px solid #21262d",display:"flex",justifyContent:"space-around",padding:"12px 0 20px"}}>
          {[
            {id:"home",icon:"🏠",label:"Hjem"},
            {id:"database",icon:"📖",label:"Øvelser"},
            {id:"profile",icon:"📋",label:"Profil"},
            {id:"stats",icon:"📊",label:"Stats"},
          ].map(item=>(
            <button key={item.id} onClick={()=>setView(item.id)}
              style={{background:"none",border:"none",cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",gap:"3px",padding:"4px 14px"}}>
              <span style={{fontSize:"20px"}}>{item.icon}</span>
              <span style={{color:view===item.id?"#4ECDC4":"#64748b",fontSize:"11px",fontWeight:view===item.id?"700":"500"}}>{item.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

