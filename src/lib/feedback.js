// Vibration og lyde (Web Audio – ingen lydfiler nødvendige)
export function vibrate(pattern) {
  try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (e) {}
}

const SOUND_KEY = "ff_sound";
// Lydstyrke for sideskift-lyden (0-1). Hæv tallet, hvis den skal være mere tydelig.
const SWITCH_GAIN = 0.3;
const BELL_GAIN = 0.6;

let audioCtx = null;

export function isSoundOn() {
  try { return localStorage.getItem(SOUND_KEY) !== "off"; } catch (e) { return true; }
}
export function setSoundOn(on) {
  try { localStorage.setItem(SOUND_KEY, on ? "on" : "off"); } catch (e) {}
}

// Mobilbrowsere tillader først lyd efter et tryk. Kaldes fra Start-knapperne.
export function unlockAudio() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === "suspended") audioCtx.resume();
  } catch (e) {}
}

// En enkelt tone med hurtig start og blød udklingning
function partial(ctx, out, freq, t0, peak, decay) {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
  osc.connect(g);
  g.connect(out);
  osc.start(t0);
  osc.stop(t0 + decay + 0.05);
}

// "Kliiing": lille meditationsklokke når en timer er færdig
export function playBell() {
  if (!isSoundOn() || !audioCtx) return;
  try {
    const ctx = audioCtx;
    const t0 = ctx.currentTime + 0.02;
    const master = ctx.createGain();
    master.gain.value = BELL_GAIN;
    master.connect(ctx.destination);
    partial(ctx, master, 880, t0, 0.5, 3.2);           // grundtone
    partial(ctx, master, 880 * 2.76, t0, 0.22, 2.0);   // overtoner som i en klokke
    partial(ctx, master, 880 * 5.4, t0, 0.08, 1.0);
    partial(ctx, master, 440, t0, 0.18, 3.6);          // blød undertone
  } catch (e) {}
}

// Kort, blød dobbelt-tone når man skal skifte side
export function playSwitch() {
  if (!isSoundOn() || !audioCtx) return;
  try {
    const ctx = audioCtx;
    const t0 = ctx.currentTime + 0.02;
    const master = ctx.createGain();
    master.gain.value = 1;
    master.connect(ctx.destination);
    partial(ctx, master, 660, t0, SWITCH_GAIN, 0.45);
    partial(ctx, master, 990, t0 + 0.2, SWITCH_GAIN, 0.55);
  } catch (e) {}
}
