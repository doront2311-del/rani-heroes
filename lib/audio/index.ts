// App-wide voice player. Client only: call getVoice() from event handlers or effects.
import { allVoiceLines } from "@/config/voice";
import { createBrowserBackend } from "./browser";
import { createVoiceQueue, type VoiceError, type VoiceQueue } from "./queue";

export type { VoiceError, VoiceQueue } from "./queue";

const errorListeners = new Set<(e: VoiceError) => void>();
/** Recent voice errors (key + reason only) until the store persists them. */
export const recentVoiceErrors: VoiceError[] = [];

let instance: VoiceQueue | null = null;

export function getVoice(): VoiceQueue {
  if (instance) return instance;
  const lines = allVoiceLines();
  instance = createVoiceQueue({
    backend: createBrowserBackend(),
    textFor: (k) => lines[k],
    onError: (e) => {
      recentVoiceErrors.push(e);
      if (recentVoiceErrors.length > 50) recentVoiceErrors.shift();
      errorListeners.forEach((l) => l(e));
    },
  });
  return instance;
}

export function onVoiceError(l: (e: VoiceError) => void): () => void {
  errorListeners.add(l);
  return () => errorListeners.delete(l);
}
