"use client";
// The gentle mistake ladder: 1 try again → 2 hint → 3 do it together. Never a sad sound.
import { say, sfx } from "@/lib/audio";

export function mistake(attempt: number, extra: string[] = []) {
  sfx.soft();
  if (attempt <= 1) say(["try_again", ...extra]);
  else if (attempt === 2) say(["hint", ...extra]);
  else say(["together", ...extra]);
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
