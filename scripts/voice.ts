// Generates missing voice lines in the parent's cloned voice (SPEC S14). Dev only.
//   node scripts/voice.ts           → list missing lines and their character count (no API call)
//   node scripts/voice.ts --generate → generate only the missing files, then rewrite the manifest
//   node scripts/voice.ts --rates    → set a playback rate for generated lines (recorded pace)
//   node scripts/voice.ts --manifest → rewrite public/audio/manifest.json from the files on disk
// Never overwrites or renames an existing file. Needs ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID
// in .env.local (ELEVENLABS_MODEL_ID is optional).
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { CONFIG } from "../lib/config.ts";
import { LINES, NEW_LINE_KEYS } from "../lib/voice/lines.ts";

const root = path.resolve(import.meta.dirname, "..");
const audioDir = path.join(root, "public/audio");
const manifestPath = path.join(audioDir, "manifest.json");

type Entry = { text: string | null; file: string; source: "recorded" | "generated"; rate?: number };

function readEnv(): Record<string, string> {
  const file = path.join(root, ".env.local");
  if (!existsSync(file)) return {};
  const env: Record<string, string> = {};
  for (const line of readFileSync(file, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return env;
}

function readManifest(): Record<string, Entry> {
  if (!existsSync(manifestPath)) return {};
  const raw = JSON.parse(readFileSync(manifestPath, "utf8"));
  if (Array.isArray(raw)) return {}; // mvp-v1 format: a plain list of keys
  return raw;
}

function writeManifest() {
  const prev = readManifest();
  const out: Record<string, Entry> = {};
  const files = readdirSync(audioDir).filter((f) => f.endsWith(".mp3")).sort();
  for (const f of files) {
    const key = f.slice(0, -4);
    out[key] = { text: LINES[key] ?? null, file: f, source: prev[key]?.source ?? "recorded" };
    if (prev[key]?.rate) out[key].rate = prev[key].rate;
  }
  writeFileSync(manifestPath, JSON.stringify(out, null, 1) + "\n");
  return out;
}

/**
 * Generated lines come out slower than the recorded ones. Each gets a playback rate that brings it
 * to the recorded pace (seconds per letter); the file itself is never changed. Needs ffprobe.
 */
export function paceRate(seconds: number, text: string): number {
  const letters = text.replace(/[\u0591-\u05C7]/g, "").replace(/[^\u05D0-\u05EAa-zA-Z]/g, "").length;
  if (letters < CONFIG.voice.minLettersForPace) return 1;
  const r = seconds / letters / CONFIG.voice.secPerLetter;
  return r < 1.03 ? 1 : Math.round(Math.min(CONFIG.voice.maxRate, r) * 100) / 100;
}

function addRates(m: Record<string, Entry>) {
  let n = 0;
  for (const e of Object.values(m)) {
    if (e.source !== "generated" || e.rate !== undefined || !e.text) continue;
    const out = execFileSync("ffprobe", ["-v", "quiet", "-show_entries", "format=duration", "-of", "csv=p=0", path.join(audioDir, e.file)]);
    e.rate = paceRate(parseFloat(out.toString()), e.text);
    n++;
  }
  writeFileSync(manifestPath, JSON.stringify(m, null, 1) + "\n");
  return n;
}

const missing = () => NEW_LINE_KEYS.filter((k) => !existsSync(path.join(audioDir, `${k}.mp3`)));

async function generate() {
  const env = { ...readEnv(), ...process.env };
  const key = env.ELEVENLABS_API_KEY;
  const voice = env.ELEVENLABS_VOICE_ID;
  const model = env.ELEVENLABS_MODEL_ID || "eleven_v3";
  if (!key || !voice) throw new Error("Set ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID in .env.local");
  const todo = missing();
  const generated: string[] = [];
  for (const k of todo) {
    const file = path.join(audioDir, `${k}.mp3`);
    if (existsSync(file)) continue;
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {
      method: "POST",
      headers: { "xi-api-key": key, "content-type": "application/json", accept: "audio/mpeg" },
      body: JSON.stringify({ text: LINES[k], model_id: model, language_code: "he" }),
    });
    if (!res.ok) {
      console.error(`✗ ${k}: ${res.status} ${(await res.text()).slice(0, 200)}`);
      break; // stop on the first error so credits are not spent on a broken setup
    }
    writeFileSync(file, Buffer.from(await res.arrayBuffer()), { flag: "wx" });
    generated.push(k);
    console.log(`✓ ${k}`);
  }
  const manifest = writeManifest();
  for (const k of generated) manifest[k].source = "generated";
  addRates(manifest);
  console.log(`Generated ${generated.length} of ${todo.length} missing lines.`);
}

const arg = process.argv[2];
if (arg === "--generate") {
  await generate();
} else if (arg === "--rates") {
  console.log(`Playback rate set for ${addRates(readManifest())} generated lines.`);
} else if (arg === "--manifest") {
  const m = writeManifest();
  console.log(`Manifest: ${Object.keys(m).length} files.`);
} else {
  const todo = missing();
  const chars = todo.reduce((s, k) => s + LINES[k].length, 0);
  for (const k of todo) console.log(`${k}\t${LINES[k]}`);
  console.log(`\n${todo.length} missing lines, ${chars} characters.`);
}
