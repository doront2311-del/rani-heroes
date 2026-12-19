import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { allVoiceLines } from "@/config/voice";
import { missingKeys, type VoiceManifest } from "@/lib/voice-manifest";

const audioDir = join(__dirname, "..", "audio");
const manifest: VoiceManifest = JSON.parse(readFileSync(join(audioDir, "manifest.json"), "utf8"));
const exists = (f: string) => existsSync(join(audioDir, f)) && statSync(join(audioDir, f)).size > 0;

describe("voice files", () => {
  it("every line the game uses has a manifest entry and an mp3 file", () => {
    expect(missingKeys(allVoiceLines(), manifest, exists)).toEqual([]);
  });

  it("every manifest entry points to a real file", () => {
    const broken = Object.entries(manifest).filter(([, e]) => !exists(e.file)).map(([k]) => k);
    expect(broken).toEqual([]);
  });

  it("missingKeys catches a deleted file", () => {
    const needed = { a: "x", b: "y" };
    const m: VoiceManifest = {
      a: { text: "x", file: "a.mp3", source: "generated" },
      b: { text: "y", file: "b.mp3", source: "generated" },
    };
    expect(missingKeys(needed, m, (f) => f !== "b.mp3")).toEqual(["b"]);
  });
});

describe("voice file naming", () => {
  it("every manifest file is <key>.mp3 (the player relies on it)", () => {
    for (const [k, v] of Object.entries(manifest)) expect(v.file).toBe(`${k}.mp3`);
  });
});
