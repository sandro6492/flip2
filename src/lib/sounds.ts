/**
 * Zero-asset sound engine — tiny WebAudio synth so the platform has
 * satisfying audio feedback without shipping binary sound files.
 * All playback respects the user's sound toggle in the settings store.
 */
"use client";

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    ctx ??= new (window.AudioContext || (window as any).webkitAudioContext)();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, duration: number, type: OscillatorType = "sine", gain = 0.08, when = 0) {
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime + when);
  g.gain.setValueAtTime(gain, ac.currentTime + when);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + when + duration);
  osc.connect(g).connect(ac.destination);
  osc.start(ac.currentTime + when);
  osc.stop(ac.currentTime + when + duration);
}

export const sounds = {
  click: () => tone(660, 0.06, "triangle", 0.05),
  bet: () => {
    tone(440, 0.08, "triangle", 0.06);
    tone(660, 0.1, "triangle", 0.06, 0.07);
  },
  coin: () => {
    tone(988, 0.12, "square", 0.03);
    tone(1319, 0.18, "square", 0.03, 0.06);
  },
  tick: () => tone(1200, 0.03, "square", 0.02),
  reveal: () => tone(523, 0.12, "sine", 0.06),
  win: () => {
    tone(523, 0.14, "triangle", 0.08);
    tone(659, 0.14, "triangle", 0.08, 0.1);
    tone(784, 0.22, "triangle", 0.09, 0.2);
  },
  bigWin: () => {
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.2, "triangle", 0.09, i * 0.09));
  },
  lose: () => {
    tone(330, 0.16, "sawtooth", 0.045);
    tone(220, 0.28, "sawtooth", 0.045, 0.12);
  },
  crash: () => {
    tone(200, 0.3, "sawtooth", 0.07);
    tone(90, 0.5, "sawtooth", 0.07, 0.1);
  },
  caseTick: (i: number) => tone(500 + (i % 12) * 40, 0.03, "square", 0.018),
};
