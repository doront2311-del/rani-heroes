"use client";
// The gentle mistake ladder: 1 try again → 2 hint → 3 do it together. Never a sad sound.
import { say, sfx } from "@/lib/audio";
import { CONFIG } from "@/lib/config";

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Say the lines, then go on when they end, so the next round does not cut them off. */
export async function sayThen(keys: string[], next: () => void) {
  await Promise.all([Promise.race([say(keys), wait(CONFIG.round.maxWaitMs)]), wait(CONFIG.round.minWaitMs)]);
  next();
}

/** `first` is said before the help (the name of the picture he chose), `extra` after it. */
export function mistake(attempt: number, extra: string[] = [], first: string[] = []) {
  sfx.soft();
  say([...first, attempt <= 1 ? "try_again" : attempt === 2 ? "hint" : "together", ...extra]);
}

export function praise(extra: string[] = []) {
  sfx.success();
  say([...extra, `praise_${Math.floor(Math.random() * 6)}`]);
}

export const likeKey = (k: string, i: number) => (i === 0 ? `${k}_like` : `${k}_like_${i}`);
export const wordKey = (k: string, i: number) => (i === 0 ? `w_${k}` : `w_${k}_${i}`);

export function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

export const randInt = (n: number) => Math.floor(Math.random() * n);
export const rand = () => Math.random();
export const now = () => Date.now();
