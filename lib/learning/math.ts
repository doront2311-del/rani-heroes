// Pure arithmetic item builders (SPEC S4).
import { GAME } from "@/config/game";
import { shuffle } from "@/lib/mission";

export interface Addition {
  a: number;
  b: number;
  sum: number;
  /** Distinct answer options, one of them the sum. */
  options: number[];
}

/** a + b with a, b ≥ 1, sum ≤ maxSum, and `choices` distinct options in 1..maxSum. */
export function makeAddition(rand: () => number, maxSum = GAME.math.maxSum, choices = GAME.math.choices): Addition {
  const sum = 2 + Math.floor(rand() * (maxSum - 1)); // 2..maxSum
  const a = 1 + Math.floor(rand() * (sum - 1)); // 1..sum-1
  const b = sum - a;
  const near = shuffle(
    Array.from({ length: maxSum }, (_, i) => i + 1).filter((v) => v !== sum && Math.abs(v - sum) <= 3),
    rand,
  );
  const far = shuffle(Array.from({ length: maxSum }, (_, i) => i + 1).filter((v) => v !== sum && !near.includes(v)), rand);
  const wrong = [...near, ...far].slice(0, choices - 1);
  return { a, b, sum, options: shuffle([sum, ...wrong], rand) };
}

/** Highest die face per level: small numbers first. */
export function dieMax(level: number): number {
  return [3, 5, 6][Math.min(2, Math.max(0, level - 1))];
}

export function rollDie(rand: () => number, level: number): number {
  return 1 + Math.floor(rand() * dieMax(level));
}
