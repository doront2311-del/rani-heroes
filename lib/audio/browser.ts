// Browser backend for the voice queue: one shared <audio> element for voice
// lines (files are audio/<key>.mp3, served from /audio) and Hebrew speechSynthesis
// as the fallback when a file is missing or fails.
import type { AudioBackend } from "./queue";

export function voiceUrl(key: string): string {
  return `/audio/${key}.mp3`;
}

export function createBrowserBackend(): AudioBackend {
  const el = new Audio();
  el.preload = "auto";
  let finish: ((ok: boolean) => void) | null = null;

  const settle = (ok: boolean) => {
    const f = finish;
    finish = null;
    f?.(ok);
  };
  el.addEventListener("ended", () => settle(true));
  el.addEventListener("error", () => settle(false));

  function hebrewVoice(): SpeechSynthesisVoice | undefined {
    return speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith("he"));
  }

  return {
    playFile(key, signal) {
      settle(false);
      return new Promise<boolean>((resolve) => {
        finish = resolve;
        signal.addEventListener("abort", () => settle(true), { once: true });
        el.src = voiceUrl(key);
        el.currentTime = 0;
        el.play().catch((err: unknown) => {
          // Autoplay blocked is not a missing file: report as played so we don't spam TTS.
          const blocked = err instanceof DOMException && err.name === "NotAllowedError";
          settle(blocked);
        });
      });
    },
    speak(text, signal) {
      if (typeof speechSynthesis === "undefined") return Promise.resolve();
      return new Promise<void>((resolve) => {
        // Some devices never fire onend (or have no Hebrew voice): never let the queue hang.
        const guard = setTimeout(resolve, 1500 + text.length * 90);
        const u = new SpeechSynthesisUtterance(text);
        u.lang = "he-IL";
        const v = hebrewVoice();
        if (v) u.voice = v;
        u.onend = () => {
          clearTimeout(guard);
          resolve();
        };
        u.onerror = () => {
          clearTimeout(guard);
          resolve();
        };
        signal.addEventListener(
          "abort",
          () => {
            speechSynthesis.cancel();
            resolve();
          },
          { once: true },
        );
        speechSynthesis.speak(u);
      });
    },
    stopAll() {
      el.pause();
      settle(true);
      if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
    },
  };
}
