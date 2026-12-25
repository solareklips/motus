import { useState, useEffect } from "react";
import { FEDB_SOURCES, fedbError, fedbSrc, findPhotoMatch, isPhotoHidden, loadFedb, setFedbCache } from "../lib/photos.js";

export function ExerciseIllustration({ exercise, size = 180, animated = true }) {
  const [list, setList] = useState(undefined);   // undefined = henter, null = fejlede
  const [frame, setFrame] = useState(0);
  const [srcIdx, setSrcIdx] = useState(fedbSrc);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    loadFedb().then(l => { if (l) setFedbCache(l); if (alive) { setList(l); setSrcIdx(fedbSrc); } });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!animated) { setFrame(0); return; }
    const t = setInterval(() => setFrame(f => 1 - f), 1100);
    return () => clearInterval(t);
  }, [animated]);

  useEffect(() => { setImgFailed(false); }, [exercise?.id]);

  if (list === undefined) return (
    <div style={{width:size,height:size,display:"flex",alignItems:"center",justifyContent:"center"}}>
      <div style={{width:26,height:26,border:"3px solid #21262d",borderTop:"3px solid #4ECDC4",borderRadius:"50%",animation:"ff-spin 0.8s linear infinite"}}/>
    </div>
  );

  const match = findPhotoMatch(exercise, list);

  if (!match || imgFailed || isPhotoHidden(exercise?.id)) {
    const reason = list === null
      ? "Fotodatabasen kunne ikke hentes: " + (fedbError || "ukendt fejl")
      : isPhotoHidden(exercise?.id) ? "Billedet er skjult"
      : imgFailed ? "Fotos blev blokeret/kunne ikke indlæses"
      : "Ingen foto til denne øvelse endnu";
    return (
      <div style={{width:size}}>
        <FallbackIllustration exercise={exercise} size={size} animated={animated}/>
        {size >= 120 && (imgFailed || list === null) && <div style={{color:"#f59e0b",fontSize:10,textAlign:"center",marginTop:2,lineHeight:1.3}}>{reason}</div>}
      </div>
    );
  }

  const imgs = match.entry.img;
  const hasTwo = imgs.length > 1;
  const base = FEDB_SOURCES[srcIdx].img;
  const onErr = () => {
    if (srcIdx + 1 < FEDB_SOURCES.length) setSrcIdx(srcIdx + 1);
    else setImgFailed(true);
  };
  const imgStyle = (i) => ({
    position:"absolute", inset:0, width:"100%", height:"100%", objectFit:"contain",
    opacity: (hasTwo ? frame === i : i === 0) ? 1 : 0, transition:"opacity 0.35s ease",
  });

  return (
    <div style={{width:size,height:size >= 120 ? Math.round(size * 0.68) : size,position:"relative",borderRadius:12,overflow:"hidden",background:"#f8fafc"}}>
      {imgs.slice(0,2).map((p,i) => (
        <img key={base + p} src={base + p} alt={exercise?.name || "Øvelse"} loading="lazy"
          onError={onErr} style={imgStyle(i)}/>
      ))}
    </div>
  );
}

// Samme komponent til test-siden — bruger PoseIllustration = ExerciseIllustration
// men med exercise-objektet bygget fra test-data
export function PoseIllustration({ type, size = 180, animated = true }) {
  // Byg et syntetisk exercise-objekt fra test-typen så AI ved hvad den skal tegne
  const testExercises = {
    hip_flexors:   { id:"test_hip_flexors",   name:"Knælende udfald",         description:"Knæl på det ene knæ og skub hoften frem. Mærk strækket foran i hoften og hoftebøjeren.", muscles:["Iliopsoas","Rectus femoris"], bodyArea:"Hofte", category:"hip_flexors" },
    hamstrings:    { id:"test_hamstrings",    name:"Stående fremad fold",      description:"Stå med strakte knæ og fold fremad. Mærk strækket bag i lårene.", muscles:["Hamstrings"], bodyArea:"Baglår", category:"hamstrings" },
    hip_rotators:  { id:"test_hip_rotators",  name:"90/90 siddende",           description:"Sid med begge ben i 90 graders vinkel — ét foran og ét til siden. Test hofte-rotationen.", muscles:["Piriformis","Hip rotators"], bodyArea:"Hofte", category:"hip_rotators" },
    thoracic:      { id:"test_thoracic",      name:"Siddende thorakal rotation",description:"Sid oprejst og rotér kun overkroppen — ikke hofterne — maksimalt til siden.", muscles:["Thoracic rotators"], bodyArea:"Øvre ryg", category:"thoracic" },
    shoulders:     { id:"test_shoulders",     name:"Overhead skuldertest",      description:"Stå med ryggen mod væggen og løft armene strakt over hovedet. Hænderne skal røre væggen.", muscles:["Deltoids","Rotator cuff"], bodyArea:"Skulder", category:"shoulders" },
    ankles:        { id:"test_ankles",        name:"Knæ mod væg",               description:"Stå 10 cm fra væggen og pres knæet frem mod væggen uden at løfte hælen fra gulvet.", muscles:["Gastrocnemius","Ankle joint"], bodyArea:"Ankel", category:"ankles" },
    squat_mobility:{ id:"test_squat",         name:"Dybt squat hold",           description:"Sæt dig i fuldt squat med fødder skulder-bredde. Hold hælene nede og brystet oppe.", muscles:["Hip flexors","Adductors","Ankles"], bodyArea:"Hofte/Ankel", category:"squat_mobility" },
    lower_back:    { id:"test_lower_back",    name:"Knæ til bryst",             description:"Lig på ryggen og træk begge knæ ind til brystet. Pres lænden flad mod gulvet.", muscles:["Erector spinae","Multifidus"], bodyArea:"Lænde", category:"lower_back" },
  };
  const ex = testExercises[type];
  if (!ex) return null;
  return <ExerciseIllustration exercise={ex} size={size} animated={animated}/>;
}

// ─────────────────────────────────────────────────────────────
// FALLBACK — vises hvis API fejler eller inden SVG er klar
// Tydelig, farverig infografik-stil (ikke stickfigure)
// ─────────────────────────────────────────────────────────────
export function FallbackIllustration({ exercise, size = 180 }) {
  const label = (exercise && exercise.muscles && exercise.muscles[0]) || (exercise && exercise.bodyArea) || "Øvelse";
  const small = size < 120;
  return (
    <div style={{width:size,height:small ? size : Math.round(size * 0.68),borderRadius:12,background:"#0D1117",border:"1px dashed #30363d",
      display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:4,boxSizing:"border-box",padding:4,textAlign:"center"}}>
      <div style={{color:"#4ECDC4",fontSize:small ? 9 : 15,fontWeight:700,lineHeight:1.2}}>{label}</div>
      {!small && <div style={{color:"#64748b",fontSize:11}}>Intet billede endnu</div>}
    </div>
  );
}

