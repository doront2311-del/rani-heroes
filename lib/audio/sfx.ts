// Short synthesized effects (WebAudio, no files, no library). Never a sad sound.
export type Sfx = "tap" | "correct" | "coin" | "win" | "whoosh";

let ctx: AudioContext | null = null;
let muted = false;

export function setSfxMuted(m: boolean) {
  muted = m;
}

function tone(c: AudioContext, freq: number, start: number, dur: number, type: OscillatorType = "sine", vol = 0.18) {
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, start);
  g.gain.linearRampToValueAtTime(vol, start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g).connect(c.destination);
  o.start(start);
  o.stop(start + dur + 0.02);
}

export function playSfx(s: Sfx) {
  if (muted || typeof window === "undefined" || !("AudioContext" in window)) return;
  ctx ??= new AudioContext();
  const c = ctx;
  if (c.state === "suspended") void c.resume();
  const t = c.currentTime;
  switch (s) {
    case "tap":
      tone(c, 660, t, 0.08, "triangle", 0.1);
      break;
    case "correct":
      tone(c, 784, t, 0.12);
      tone(c, 1047, t + 0.1, 0.2);
      break;
    case "coin":
      tone(c, 988, t, 0.08, "square", 0.06);
      tone(c, 1319, t + 0.07, 0.25, "square", 0.06);
      break;
    case "win":
      [523, 659, 784, 1047].forEach((f, i) => tone(c, f, t + i * 0.12, 0.3));
      break;
    case "whoosh": {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(200, t);
      o.frequency.exponentialRampToValueAtTime(1200, t + 0.35);
      g.gain.setValueAtTime(0.05, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
      o.connect(g).connect(c.destination);
      o.start(t);
      o.stop(t + 0.42);
      break;
    }
  }
}
