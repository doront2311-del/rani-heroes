// Pure session rules (SPEC S9, S1 golden missions, S16 stickers).
import { GAME } from "@/config/game";

export interface SessionClock {
  /** Active play time so far (ms): counted only while visible and not idle. */
  activeMs: number;
  lastInputAt: number;
}

/** Advance the clock by one tick. Time counts only while the app is visible and someone touched it lately. */
export function tick(c: SessionClock, now: number, dtMs: number, visible: boolean, idleEndMin = GAME.session.idleEndMin): SessionClock & { idle: boolean } {
  const idle = now - c.lastInputAt >= idleEndMin * 60_000;
  return { ...c, activeMs: visible && !idle ? c.activeMs + dtMs : c.activeMs, idle };
}

/** Soft limit reached? (parent extensions add minutes). Never interrupts a mission: the caller decides when to act. */
export function overSoftLimit(activeMs: number, sessionMin: number, extendedMin = 0): boolean {
  return activeMs >= (sessionMin + extendedMin) * 60_000;
}

export interface Golden {
  day: string;
  items: Record<string, string>;
  done: string[];
}

/**
 * Golden missions for today: one per world. A golden mission not done yet stays (carried over);
 * worlds that were done get a fresh pick on a new day.
 */
export function goldenForDay(prev: Golden, today: string, pick: (world: string) => string, worlds: readonly string[]): Golden {
  if (prev.day === today) {
    const items = { ...prev.items };
    for (const w of worlds) if (!items[w]) items[w] = pick(w);
    return { ...prev, items };
  }
  const items: Record<string, string> = {};
  for (const w of worlds) items[w] = prev.items[w] && !prev.done.includes(w) ? prev.items[w] : pick(w);
  return { day: today, items, done: [] };
}

export function isGolden(g: Golden, world: string, item: string): boolean {
  return g.items[world] === item && !g.done.includes(world);
}

export const stickerId = (world: string, item: string, golden = false) => `${golden ? "gold:" : ""}${world}:${item}`;
