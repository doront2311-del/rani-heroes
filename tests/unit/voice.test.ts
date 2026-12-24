import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { LINES, NEW_LINE_KEYS } from "@/lib/voice/lines";
import { usedVoiceKeys } from "@/lib/voice/used";

const audio = path.resolve(__dirname, "../../public/audio");

describe("voice files", () => {
  it("every key the game uses has a line of text", () => {
    expect(usedVoiceKeys().filter((k) => !LINES[k])).toEqual([]);
  });
  it("every key the game uses has an mp3 and is in the manifest", () => {
    const manifest = JSON.parse(readFileSync(path.join(audio, "manifest.json"), "utf8"));
    const missing = usedVoiceKeys().filter((k) => !existsSync(path.join(audio, `${k}.mp3`)) || !manifest[k]);
    expect(missing).toEqual([]);
  });
  it("new lines never replace a recorded file", () => {
    const manifest = JSON.parse(readFileSync(path.join(audio, "manifest.json"), "utf8"));
    expect(NEW_LINE_KEYS.filter((k) => manifest[k]?.source === "recorded")).toEqual([]);
  });
});
