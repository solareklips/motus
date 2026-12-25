import { useState, useEffect, useRef } from "react";
import { playBell, playSwitch, unlockAudio, vibrate } from "./feedback.js";

export const SWITCH_SEC = 5;   // pause når man skifter side

export const GAP_SEC = 10;     // tid mellem øvelser i en session

// Faser: én hold-fase, eller side 1 -> skift -> side 2
export function buildPhases(ex, hold) {
  const t = hold || ex.hold || 40;
  return ex.twoSide
    ? [{ label: "1. side", sec: t }, { label: "Skift side", sec: SWITCH_SEC, switching: true }, { label: "2. side", sec: t }]
    : [{ label: "Hold", sec: t }];
}

export function usePhaseTimer(phases, resetKey) {
  const [idx, setIdx] = useState(0);
  const [remaining, setRemaining] = useState(phases[0].sec);
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const timer = useRef(null);
  const st = useRef({ idx: 0, rem: phases[0].sec });
  const ph = useRef(phases);
  ph.current = phases;

  const stop = () => { clearInterval(timer.current); timer.current = null; };
  const tick = () => {
    const s = st.current;
    s.rem -= 1;
    setElapsed(e => e + 1);
    if (s.rem <= 0) {
      const next = s.idx + 1;
      if (next >= ph.current.length) {
        stop(); setRemaining(0); setRunning(false); setDone(true);
        vibrate([200, 100, 200, 100, 300]);
        playBell();
        return;
      }
      s.idx = next; s.rem = ph.current[next].sec; setIdx(next);
      vibrate(ph.current[next].switching ? [150, 80, 150] : [400]);
      if (ph.current[next].switching) playSwitch();
    }
    setRemaining(s.rem);
  };
  const start = () => { if (timer.current) return; unlockAudio(); setRunning(true); timer.current = setInterval(tick, 1000); };
  const pause = () => { stop(); setRunning(false); };

  useEffect(() => {   // nulstil ved ny øvelse
    stop();
    st.current = { idx: 0, rem: ph.current[0].sec };
    setIdx(0); setRemaining(ph.current[0].sec); setElapsed(0); setRunning(false); setDone(false);
  }, [resetKey]);
  useEffect(() => stop, []);

  return { idx, remaining, elapsed, running, done, start, pause, phase: phases[Math.min(idx, phases.length - 1)] };
}

