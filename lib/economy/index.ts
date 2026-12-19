// Pure economy rules (SPEC S7, appendix E). Grows in phase 6 (balance, purchases).
import { GAME } from "@/config/game";

/** Coins (bolts) for a finished mission. Golden missions multiply. Never negative. */
export function coinsFor(stars: number, golden: boolean, cfg = GAME): number {
  const s = Math.min(3, Math.max(1, Math.round(stars)));
  const base = cfg.economy.coinsByStars[s - 1];
  return golden ? base * cfg.golden.coinMultiplier : base;
}
