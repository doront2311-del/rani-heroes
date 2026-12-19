import { describe, expect, it } from "vitest";
import { createVoiceQueue, ttsLine, type AudioBackend, type VoiceError } from "./queue";

type Ev = string;

function fakeBackend(missing: Set<string> = new Set()) {
  const log: Ev[] = [];
  const pending: Array<() => void> = [];
  const backend: AudioBackend = {
    playFile(key, signal) {
      log.push(`play:${key}`);
      if (missing.has(key)) return Promise.resolve(false);
      return new Promise((res) => {
        const end = () => res(true);
        pending.push(end);
        signal.addEventListener("abort", end, { once: true });
      });
    },
    speak(text) {
      log.push(`tts:${text}`);
      return Promise.resolve();
    },
    stopAll() {
      log.push("stop");
    },
  };
  /** Finish the line that is currently playing. */
  const endCurrent = async () => {
    pending.shift()?.();
    await flush();
  };
  return { backend, log, endCurrent };
}

const flush = () => new Promise((r) => setTimeout(r, 0));
const texts: Record<string, string> = { a: "A", b: "B", c: "C" };

describe("voice queue", () => {
  it("plays lines of one call in order", async () => {
    const f = fakeBackend();
    const q = createVoiceQueue({ backend: f.backend, textFor: (k) => texts[k] });
    const done = q.say(["a", "b"]);
    await flush();
    expect(f.log).toEqual(["stop", "play:a"]);
    await f.endCurrent();
    expect(f.log.at(-1)).toBe("play:b");
    await f.endCurrent();
    await done;
    expect(q.playing).toBe(false);
  });

  it("a new say interrupts by default", async () => {
    const f = fakeBackend();
    const q = createVoiceQueue({ backend: f.backend, textFor: (k) => texts[k] });
    const first = q.say(["a", "b"]);
    await flush();
    q.say("c");
    await first; // resolves on interrupt
    await flush();
    expect(f.log).not.toContain("play:b");
    expect(f.log.at(-1)).toBe("play:c");
  });

  it("interrupt:false appends after the current lines", async () => {
    const f = fakeBackend();
    const q = createVoiceQueue({ backend: f.backend, textFor: (k) => texts[k] });
    q.say("a");
    q.say("b", { interrupt: false });
    await flush();
    expect(f.log).toEqual(["stop", "play:a"]);
    await f.endCurrent();
    expect(f.log.at(-1)).toBe("play:b");
  });

  it("falls back to TTS and logs the key only when a file fails", async () => {
    const f = fakeBackend(new Set(["b"]));
    const errors: VoiceError[] = [];
    const q = createVoiceQueue({
      backend: f.backend,
      textFor: (k) => texts[k],
      onError: (e) => errors.push(e),
      now: () => 42,
    });
    q.say("b");
    await flush();
    expect(f.log).toEqual(["stop", "play:b", "tts:B"]);
    expect(errors).toEqual([{ key: "b", reason: "file_failed", at: 42 }]);
    expect(JSON.stringify(errors)).not.toContain("B");
  });

  it("reports unknown keys without playing", async () => {
    const f = fakeBackend();
    const errors: VoiceError[] = [];
    const q = createVoiceQueue({ backend: f.backend, textFor: (k) => texts[k], onError: (e) => errors.push(e) });
    await q.say("zzz");
    expect(f.log).toEqual(["stop"]);
    expect(errors.map((e) => e.reason)).toEqual(["unknown_key"]);
  });

  it("speaks tts: lines directly, with no file and no error", async () => {
    const f = fakeBackend();
    const errors: VoiceError[] = [];
    const q = createVoiceQueue({ backend: f.backend, textFor: (k) => texts[k], onError: (e) => errors.push(e) });
    await q.say([ttsLine("סבתא")]);
    expect(f.log).toEqual(["stop", "tts:סבתא"]);
    expect(errors).toEqual([]);
  });

  it("muted plays nothing and say resolves at once", async () => {
    const f = fakeBackend();
    const q = createVoiceQueue({ backend: f.backend, textFor: (k) => texts[k] });
    q.setMuted(true);
    await q.say("a");
    expect(f.log.filter((e) => e.startsWith("play"))).toEqual([]);
  });

  it("stop resolves queued calls", async () => {
    const f = fakeBackend();
    const q = createVoiceQueue({ backend: f.backend, textFor: (k) => texts[k] });
    const a = q.say("a");
    const b = q.say("b", { interrupt: false });
    q.stop();
    await Promise.all([a, b]);
    expect(q.playing).toBe(false);
  });
});
