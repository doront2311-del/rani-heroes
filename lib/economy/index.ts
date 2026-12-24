// Stars, hero levels, ברקים and the shop (SPEC S7, S17, appendix E). Pure: no I/O.
import type { Lock, ShopItem } from "../content/heroes.ts";

export type StarRules = { byAccuracy: readonly [number, number, number]; goldenBonus: number };
export type LevelRules = { first: number; step: number; nearHintAt: number; visualEvery: number };

/** 1–3 stars from a mission's accuracy (0..1). Every finished mission earns at least one. */
export function starsFor(accuracy: number, rules: StarRules): 1 | 2 | 3 {
  if (accuracy >= rules.byAccuracy[2]) return 3;
  if (accuracy >= rules.byAccuracy[1]) return 2;
  return 1;
}

export type MissionReward = { stars: 1 | 2 | 3; heroStars: number; coins: number };

export function missionReward(accuracy: number, golden: boolean, s: StarRules, coinsByStars: readonly [number, number, number], goldenMultiplier: number): MissionReward {
  const stars = starsFor(accuracy, s);
  const coins = coinsByStars[stars - 1] * (golden ? goldenMultiplier : 1);
  return { stars, heroStars: stars + (golden ? s.goldenBonus : 0), coins };
}

/** Total stars needed to reach `level` (level 1 needs 0). */
export function starsForLevel(level: number, r: LevelRules): number {
  if (level <= 1) return 0;
  return r.first + (level - 2) * r.step;
}

export function levelFromStars(stars: number, r: LevelRules): number {
  if (stars < r.first) return 1;
  return 2 + Math.floor((stars - r.first) / r.step);
}

/** Share of the way from the current level to the next (0..1). */
export function levelProgress(stars: number, r: LevelRules): number {
  const lvl = levelFromStars(stars, r);
  const a = starsForLevel(lvl, r);
  const b = starsForLevel(lvl + 1, r);
  return (stars - a) / (b - a);
}

/** Visual stage of a hero: changes every `visualEvery` levels (0 at levels 1–4, 1 at 5–9…). */
export const visualStage = (level: number, r: LevelRules) => Math.floor(level / r.visualEvery);

export type Wallet = {
  coins: number;
  owned: readonly string[];
  maxHeroLevel: number; // highest level among all of the child's heroes
  knownLetters: number;
};

export function isUnlocked(lock: Lock, w: Wallet): boolean {
  if (!lock) return true;
  if ("level" in lock) return w.maxHeroLevel >= lock.level;
  return w.knownLetters >= lock.knownLetters;
}

export type BuyResult =
  | { ok: true; coins: number; owned: string[] }
  | { ok: false; reason: "owned" | "locked" | "coins" };

/** Never lets the balance go below zero, never sells a locked item, never sells an item twice. */
export function buy(item: ShopItem, w: Wallet): BuyResult {
  if (w.owned.includes(item.id)) return { ok: false, reason: "owned" };
  if (!isUnlocked(item.lock, w)) return { ok: false, reason: "locked" };
  if (w.coins < item.price) return { ok: false, reason: "coins" };
  return { ok: true, coins: w.coins - item.price, owned: [...w.owned, item.id] };
}
