// Voice queue: plays lines one after another without ever blocking input.
// The backend (real <audio> + speechSynthesis in the browser, a fake in tests)
// is injected so the ordering and fallback rules can be unit-tested.

export interface AudioBackend {
  /** Play a recorded file. Resolves true when it played to the end, false if it failed to load or play. */
  playFile(key: string, signal: AbortSignal): Promise<boolean>;
  /** Speak text with the device TTS. Resolves when done (or immediately if TTS is unavailable). */
  speak(text: string, signal: AbortSignal): Promise<void>;
  /** Stop whatever is sounding right now. */
  stopAll(): void;
}

/** A "key" that is spoken text, for lines that have no recording (parent-added words). */
export const TTS_PREFIX = "tts:";
export const ttsLine = (text: string) => TTS_PREFIX + text;

export interface VoiceError {
  key: string;
  reason: "file_failed" | "unknown_key";
  at: number;
}

export interface QueueOptions {
  backend: AudioBackend;
  /** key → text, used for the TTS fallback. */
  textFor: (key: string) => string | undefined;
  /** Called once per failed line. Only the key is reported, never the text (it may hold the child's name). */
  onError?: (e: VoiceError) => void;
  now?: () => number;
}

export interface SayOptions {
  /** Drop everything queued or playing and start these lines now (default true: a new instruction replaces the old one). */
  interrupt?: boolean;
}

export interface VoiceQueue {
  /** Queue one or more lines. The promise resolves when these lines finished or were interrupted; callers never need to await it. */
  say(keys: string | string[], opts?: SayOptions): Promise<void>;
  stop(): void;
  setMuted(muted: boolean): void;
  readonly playing: boolean;
}

interface Job {
  keys: string[];
  done: () => void;
}

export function createVoiceQueue(o: QueueOptions): VoiceQueue {
  const now = o.now ?? Date.now;
  let jobs: Job[] = [];
  let current: { job: Job; ctl: AbortController } | null = null;
  let muted = false;

  function report(key: string, reason: VoiceError["reason"]) {
    o.onError?.({ key, reason, at: now() });
  }

  async function playKey(key: string, signal: AbortSignal) {
    // Parent-added words (S19) have no recording yet: spoken straight with TTS.
    if (key.startsWith(TTS_PREFIX)) {
      await o.backend.speak(key.slice(TTS_PREFIX.length), signal);
      return;
    }
    const text = o.textFor(key);
    if (text === undefined) {
      report(key, "unknown_key");
      return;
    }
    const ok = await o.backend.playFile(key, signal);
    if (ok || signal.aborted) return;
    report(key, "file_failed");
    await o.backend.speak(text, signal);
  }

  async function pump() {
    if (current) return;
    const job = jobs.shift();
    if (!job) return;
    const ctl = new AbortController();
    current = { job, ctl };
    try {
      for (const key of job.keys) {
        if (ctl.signal.aborted) break;
        await playKey(key, ctl.signal);
      }
    } finally {
      job.done();
      if (current?.ctl === ctl) current = null;
    }
    void pump();
  }

  function stop() {
    const dropped = jobs;
    jobs = [];
    dropped.forEach((j) => j.done());
    if (current) {
      current.ctl.abort();
      current = null;
    }
    o.backend.stopAll();
  }

  return {
    say(keys, opts) {
      const list = typeof keys === "string" ? [keys] : keys;
      if (muted || list.length === 0) return Promise.resolve();
      if (opts?.interrupt ?? true) stop();
      return new Promise<void>((resolve) => {
        jobs.push({ keys: list, done: resolve });
        void pump();
      });
    },
    stop,
    setMuted(m) {
      muted = m;
      if (m) stop();
    },
    get playing() {
      return current !== null;
    },
  };
}
