// Pure economy rules (SPEC S7, S17, appendix E): bolts, stars, hero levels, locks, purchases, gear.
// Every spend goes through `buy`, and the store runs it inside one IndexedDB transaction.
import { GAME } from "@/config/game";
import { SHOP, type ShopItem } from "@/config/shop";

type Cfg = typeof GAME;

/** Coins (bolts) for a finished mission. Golden missions multiply. Never negative. */
export function coinsFor(stars: number, golden: boolean, cfg: Cfg = GAME): number {
  const s = Math.min(3, Math.max(1, Math.round(stars)));
  const base = cfg.economy.coinsByStars[s - 1];
  return golden ? base * cfg.golden.coinMultiplier : base;
}

/** Stars a mission gives the active hero (golden adds a bonus). */
export function missionStars(stars: number, golden: boolean, cfg: Cfg = GAME): number {
  return Math.max(0, Math.round(stars)) + (golden ? cfg.stars.goldenBonus : 0);
}

/** Hero level from total stars: level 2 at `first`, then one level every `step`. */
export function levelFromStars(stars: number, cfg: Cfg = GAME): number {
  if (stars < cfg.levels.first) return 1;
  return 2 + Math.floor((stars - cfg.levels.first) / cfg.levels.step);
}

/** Stars needed to reach a level. */
export function starsForLevel(level: number, cfg: Cfg = GAME): number {
  if (level <= 1) return 0;
  return cfg.levels.first + (level - 2) * cfg.levels.step;
}

/** Where the hero is inside its current level, for the progress bar (0..1). */
export function levelProgress(stars: number, cfg: Cfg = GAME): { level: number; frac: number; near: boolean } {
  const level = levelFromStars(stars, cfg);
  const from = starsForLevel(level, cfg);
  const to = starsForLevel(level + 1, cfg);
  const frac = Math.min(1, Math.max(0, (stars - from) / (to - from)));
  return { level, frac, near: frac >= cfg.levels.nearHintAt };
}

/** Looks change every `visualEvery` levels (0 = base look). */
export function lookTier(level: number, cfg: Cfg = GAME): number {
  return Math.floor(level / cfg.levels.visualEvery);
}

export interface Wallet {
  coins: number;
  heroes: Record<string, { stars: number }>;
  owned: string[];
  activeHero: string;
  equipped: Record<string, string[]>;
}

/** Shop locks use the highest level among all heroes, so a new hero never re-locks items. */
export function maxHeroLevel(w: Pick<Wallet, "heroes">, cfg: Cfg = GAME): number {
  return Math.max(1, ...Object.values(w.heroes).map((h) => levelFromStars(h.stars, cfg)));
}

export function isUnlocked(item: ShopItem, maxLevel: number, knownLetters: number): boolean {
  const l = item.lock;
  if (l.type === "level") return maxLevel >= l.level;
  if (l.type === "knownLetters") return knownLetters >= l.count;
  return true;
}

export type BuyCheck = "ok" | "owned" | "locked" | "poor" | "unknown";

export function canBuy(w: Wallet, itemId: string, knownLetters: number, shop: ShopItem[] = SHOP, cfg: Cfg = GAME): BuyCheck {
  const item = shop.find((i) => i.id === itemId);
  if (!item) return "unknown";
  if (w.owned.includes(item.id)) return "owned";
  if (!isUnlocked(item, maxHeroLevel(w, cfg), knownLetters)) return "locked";
  if (w.coins < item.price) return "poor";
  return "ok";
}

export const heroOfItem = (itemId: string) => (itemId.startsWith("hero_") ? itemId.slice(5) : null);

/** Buy one item. Returns the wallet unchanged unless the check passes; never a negative balance. */
export function buy<W extends Wallet>(w: W, itemId: string, knownLetters: number, shop: ShopItem[] = SHOP, cfg: Cfg = GAME): { wallet: W; result: BuyCheck } {
  const result = canBuy(w, itemId, knownLetters, shop, cfg);
  if (result !== "ok") return { wallet: w, result };
  const item = shop.find((i) => i.id === itemId)!;
  const hero = heroOfItem(item.id);
  const wallet: W = {
    ...w,
    coins: w.coins - item.price,
    owned: [...w.owned, item.id],
    heroes: hero && !w.heroes[hero] ? { ...w.heroes, [hero]: { stars: 0 } } : w.heroes,
  };
  return { wallet, result };
}

/** Wear or take off owned gear on a hero. One item per slot (wearing replaces). */
export function toggleGear<W extends Wallet>(w: W, heroId: string, itemId: string, shop: ShopItem[] = SHOP): W {
  const item = shop.find((i) => i.id === itemId);
  if (!item || item.kind !== "gear" || !w.owned.includes(itemId) || !w.heroes[heroId]) return w;
  const cur = w.equipped[heroId] ?? [];
  const next = cur.includes(itemId)
    ? cur.filter((x) => x !== itemId)
    : [...cur.filter((x) => shop.find((i) => i.id === x)?.slot !== item.slot), itemId];
  return { ...w, equipped: { ...w.equipped, [heroId]: next } };
}

/** Choose the active hero (must be owned: the free hero is always owned). */
export function selectHero<W extends Wallet>(w: W, heroId: string): W {
  return w.heroes[heroId] ? { ...w, activeHero: heroId } : w;
}

/** Price shown as bolt icons up to this many, then number + icon. */
export const ICON_PRICE_MAX = 30;

/** Parent's manual grant (S11): adds bolts and/or stars to the active hero. Never goes below zero. */
export function grant<W extends Wallet>(w: W, coins: number, stars: number): W {
  const hero = w.heroes[w.activeHero] ?? { stars: 0 };
  return {
    ...w,
    coins: Math.max(0, Math.floor(w.coins + coins)),
    heroes: { ...w.heroes, [w.activeHero]: { ...hero, stars: Math.max(0, Math.floor(hero.stars + stars)) } },
  };
}
