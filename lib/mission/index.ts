// Pure rules for the shared mission frame (SPEC 3.5): wrong 1 → try again,
// wrong 2 → hint, wrong 3 → do it together. No sad sound, no penalty.
import { GAME } from "@/config/game";

export type Assist = "none" | "retry" | "hint" | "together";

/** Assist level after `wrong` wrong answers on the current item. */
export function assistFor(wrong: number): Assist {
  if (wrong <= 0) return "none";
  if (wrong === 1) return "retry";
  if (wrong === 2) return "hint";
  return "together";
}

export interface ItemOutcome {
  /** Correct on the first attempt, with no help. */
  firstTry: boolean;
  /** Number of wrong answers before the right one. */
  wrong: number;
  /** Content item practiced (letter, number, word); empty for items that teach nothing tracked. */
  item?: string;
  skill?: "recog" | "write" | "none";
  /** Writing on a blank board at level 3. */
  unaided?: boolean;
  /** 0..1 quality for items graded by score (speed track) instead of first-try. */
  score?: number;
}

/** Share of items answered right on the first attempt (0..1); scored items count their score. */
export function accuracy(outcomes: ItemOutcome[]): number {
  if (outcomes.length === 0) return 0;
  return outcomes.reduce((a, o) => a + (o.score ?? (o.firstTry ? 1 : 0)), 0) / outcomes.length;
}

/** 1..3 stars from accuracy, per GAME.stars.byAccuracy. A finished mission always earns at least 1. */
export function starsFor(acc: number, cfg: readonly [number, number, number] = GAME.stars.byAccuracy): 1 | 2 | 3 {
  if (acc >= cfg[2]) return 3;
  if (acc >= cfg[1]) return 2;
  return 1;
}

/** How many items a mission has, inside GAME.mission.items. `rand` in [0,1). */
export function missionLength(rand: number, range = GAME.mission.items): number {
  const [min, max] = range;
  return min + Math.floor(rand * (max - min + 1));
}

/** Fisher–Yates with an injected random source. */
export function shuffle<T>(arr: readonly T[], rand: () => number): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Deterministic PRNG (mulberry32) so tests and replays are stable. */
export function seeded(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}
