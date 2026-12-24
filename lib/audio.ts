"use client";
// Voice: plays public/audio/<key>.mp3 (the parent's cloned voice); a missing file falls back to
// the tablet's Hebrew text-to-speech and is logged. Playing never blocks input.
import { LINES } from "./voice/lines";

let available: Set<string> | null = null;
// Playback rate per generated line, so it matches the pace of the recorded ones (scripts/voice.ts).
const rates = new Map<string, number>();
const ready = fetch("/audio/manifest.json")
  .then((r) => (r.ok ? r.json() : {}))
  .then((m) => {
    available = new Set(Array.isArray(m) ? m : Object.keys(m));
    if (!Array.isArray(m)) for (const [k, e] of Object.entries(m as Record<string, { rate?: number }>)) if (e.rate && e.rate !== 1) rates.set(k, e.rate);
  })
  .catch(() => { available = new Set(); });

let token = 0;
let current: HTMLAudioElement | null = null;
const missingLogged = new Set<string>();
export const onMissingVoice: { cb: ((key: string) => void) | null } = { cb: null };

export function stopVoice() {
  token++;
  if (current) { current.pause(); current = null; }
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
}

function tts(text: string, my: number): Promise<void> {
  return new Promise((resolve) => {
    if (typeof speechSynthesis === "undefined" || my !== token) return resolve();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = /[a-z]/i.test(text) && !/[\u0590-\u05FF]/.test(text) ? "en-US" : "he-IL";
    const v = speechSynthesis.getVoices().find((x) => x.lang?.toLowerCase().startsWith(u.lang.slice(0, 2)));
    if (v) u.voice = v;
    u.rate = 0.95;
    u.onend = u.onerror = () => resolve();
    speechSynthesis.speak(u);
    setTimeout(resolve, 9000);
  });
}

function playFile(key: string, my: number): Promise<void> {
  return new Promise((resolve) => {
    if (my !== token) return resolve();
    const a = new Audio(`/audio/${key}.mp3`);
    a.preservesPitch = true; // faster, same voice
    a.playbackRate = rates.get(key) ?? 1;
    current = a;
    a.onended = () => resolve();
    a.onerror = () => { tts(LINES[key] ?? "", my).then(resolve); };
    a.play().catch(() => resolve());
  });
}

/** Say one or more lines in order. A new call interrupts the previous one. */
export async function say(keys: string | string[]): Promise<void> {
  stopVoice();
  const my = token;
  await ready;
  for (const key of Array.isArray(keys) ? keys : [keys]) {
    if (my !== token) return;
    if (available!.has(key)) await playFile(key, my);
    else {
      if (!missingLogged.has(key)) { missingLogged.add(key); console.warn(`voice file missing: ${key}`); onMissingVoice.cb?.(key); }
      await tts(LINES[key] ?? key, my);
    }
  }
}

// Short sound effects, synthesized (no files). No sad sounds.
let ctx: AudioContext | null = null;
function ac() {
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq: number, start: number, dur: number, type: OscillatorType = "sine", vol = 0.15) {
  const c = ac();
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(vol, c.currentTime + start);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + start + dur);
  o.connect(g).connect(c.destination);
  o.start(c.currentTime + start);
  o.stop(c.currentTime + start + dur);
}
export const sfx = {
  tap: () => tone(660, 0, 0.08, "triangle", 0.1),
  coin: () => { tone(988, 0, 0.1, "square", 0.06); tone(1319, 0.08, 0.25, "square", 0.06); },
  success: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.2, "triangle", 0.12)),
  whoosh: () => [300, 500, 800].forEach((f, i) => tone(f, i * 0.04, 0.12, "sawtooth", 0.04)),
  soft: () => tone(440, 0, 0.12, "sine", 0.08), // a gentle "not yet", never sad
  levelUp: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, i * 0.08, 0.3, "triangle", 0.12)),
};

/** Must run inside the first user tap so the tablet allows sound. */
export function unlockAudio() {
  try { ac(); } catch {}
  if (typeof speechSynthesis !== "undefined") speechSynthesis.getVoices();
}
