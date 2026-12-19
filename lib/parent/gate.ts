// Parent gate (SPEC S11): long press, then a multiplication exercise. Every parent
// action calls requireGate(), which throws if the gate isn't open (or has timed out).
import { GAME } from "@/config/game";

export interface Exercise {
  a: number;
  b: number;
  answer: number;
}

export function makeExercise(rand: () => number, [lo, hi]: readonly [number, number] = GAME.parent.gateFactors): Exercise {
  const pick = () => lo + Math.floor(rand() * (hi - lo + 1));
  const a = pick();
  const b = pick();
  return { a, b, answer: a * b };
}

/** Parses what was typed; only the exact product opens the gate. */
export function checkAnswer(ex: Exercise, typed: string): boolean {
  return /^\d{1,3}$/.test(typed.trim()) && Number(typed.trim()) === ex.answer;
}

export interface Gate {
  open(at: number): void;
  close(): void;
  isOpen(at: number): boolean;
  /** Keeps the gate open while the parent is active. Throws if closed. */
  require(at: number): void;
}

export class GateClosedError extends Error {
  constructor() {
    super("parent gate closed");
  }
}

export function createGate(openMs: number = GAME.parent.gateOpenMin * 60_000): Gate {
  let until = 0;
  return {
    open(at) {
      until = at + openMs;
    },
    close() {
      until = 0;
    },
    isOpen(at) {
      return at < until;
    },
    require(at) {
      if (!(at < until)) throw new GateClosedError();
      until = at + openMs;
    },
  };
}

/** The app's one gate. */
export const parentGate = createGate();
