// Dev-only: generates the voice lines that are missing from audio/ in the parent's cloned
// voice (ElevenLabs), then adds them to audio/manifest.json. Existing files are never
// touched, so a second run generates nothing (saves credits).
//   node scripts/voice.mts --dry     list what is missing and how many characters it costs
//   node scripts/voice.mts           generate (needs ELEVENLABS_API_KEY in .env.local)
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { allVoiceLines } from "../config/voice.ts";
import { missingKeys, type VoiceManifest } from "../lib/voice-manifest.ts";

const root = join(import.meta.dirname, "..");
const audioDir = join(root, "audio");
const manifestPath = join(audioDir, "manifest.json");

function loadEnv() {
  const p = join(root, ".env.local");
  if (!existsSync(p)) return;
  for (const line of readFileSync(p, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

async function main() {
  loadEnv();
  const dry = process.argv.includes("--dry");
  const lines = allVoiceLines();
  const manifest: VoiceManifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  const missing = missingKeys(lines, manifest, (f) => existsSync(join(audioDir, f)));
  const chars = missing.reduce((s, k) => s + lines[k].length, 0);
  console.log(`${missing.length} missing lines, ~${chars} characters`);
  if (dry || missing.length === 0) {
    for (const k of missing) console.log(`  ${k}: ${lines[k]}`);
    return;
  }
  const key = process.env.ELEVENLABS_API_KEY;
  const voice = process.env.ELEVENLABS_VOICE_ID;
  const model = process.env.ELEVENLABS_MODEL_ID ?? "eleven_v4";
  if (!key || !voice) throw new Error("ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID must be set in .env.local");

  for (const k of missing) {
    const file = `${k}.mp3`;
    const out = join(audioDir, file);
    if (existsSync(out)) throw new Error(`refusing to overwrite ${file}`);
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {
      method: "POST",
      headers: { "xi-api-key": key, "content-type": "application/json" },
      body: JSON.stringify({ text: lines[k], model_id: model }),
    });
    if (!res.ok) throw new Error(`${k}: ElevenLabs ${res.status} ${await res.text()}`);
    writeFileSync(out, Buffer.from(await res.arrayBuffer()));
    manifest[k] = { text: lines[k], file, source: "generated" };
    // Save after every line so a crash never loses paid work.
    writeFileSync(manifestPath, JSON.stringify(manifest, null, 1));
    console.log(`  ✓ ${k}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
