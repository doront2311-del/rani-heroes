// Voice: plays audio/<key>.mp3 when it exists (Doron's cloned voice, generated ahead of time),
// otherwise falls back to the device's text-to-speech.
import { LINES } from './lines.js';
const available = new Set();
let manifestLoaded = fetch('audio/manifest.json')
  .then(r => (r.ok ? r.json() : []))
  .then(list => list.forEach(k => available.add(k)))
  .catch(() => {});

let current = null;
let ctx = null;

export function stopVoice() {
  if (current) { current.pause(); current = null; }
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}

function pickVoice(lang) {
  const voices = speechSynthesis.getVoices();
  return voices.find(v => v.lang && v.lang.toLowerCase().startsWith(lang)) || null;
}

function tts(text, lang) {
  return new Promise(resolve => {
    if (!('speechSynthesis' in window)) return resolve();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === 'en' ? 'en-US' : 'he-IL';
    const v = pickVoice(lang === 'en' ? 'en' : 'he');
    if (v) u.voice = v;
    u.rate = lang === 'en' ? 0.85 : 0.95;
    u.pitch = 1.1;
    u.onend = u.onerror = () => resolve();
    speechSynthesis.speak(u);
    setTimeout(resolve, 8000);
  });
}

// say(key, text): key names the pre-generated file, text is the fallback.
export async function say(key, text = LINES[key] || '', lang = 'he') {
  stopVoice();
  await manifestLoaded;
  if (key && available.has(key)) {
    return new Promise(resolve => {
      const a = new Audio(`audio/${key}.mp3`);
      current = a;
      a.onended = a.onerror = () => resolve();
      a.play().catch(() => resolve());
    });
  }
  return tts(text, lang);
}

// Sound effects, synthesized with WebAudio (no files needed).
function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, dur, type = 'sine', vol = 0.2) {
  const c = ac();
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, c.currentTime + start);
  g.gain.setValueAtTime(0.0001, c.currentTime + start);
  g.gain.exponentialRampToValueAtTime(vol, c.currentTime + start + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + dur);
  o.connect(g).connect(c.destination);
  o.start(c.currentTime + start);
  o.stop(c.currentTime + start + dur + 0.05);
}

export const sfx = {
  unlock() { ac(); },
  tick(step = 0) { tone(520 + step * 90, 0, 0.12, 'triangle', 0.15); },
  rep(step = 0) { [0, 4, 7].forEach((s, i) => tone(440 * 2 ** ((s + step * 2) / 12), i * 0.08, 0.25, 'triangle', 0.2)); },
  win() { [0, 4, 7, 12, 7, 12, 16].forEach((s, i) => tone(523 * 2 ** (s / 12), i * 0.11, 0.3, 'square', 0.08)); },
  coin() { tone(988, 0, 0.08, 'square', 0.08); tone(1319, 0.08, 0.25, 'square', 0.08); },
  soft() { tone(330, 0, 0.18, 'sine', 0.12); },
  zap() { const c = ac(); const o = c.createOscillator(); const g = c.createGain(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(1400, c.currentTime); o.frequency.exponentialRampToValueAtTime(200, c.currentTime + 0.35);
    g.gain.setValueAtTime(0.08, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.4);
    o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + 0.45); },
};

if ('speechSynthesis' in window) speechSynthesis.getVoices();
