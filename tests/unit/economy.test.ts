import { describe, expect, it } from "vitest";
import { buy, isUnlocked, levelFromStars, levelProgress, missionReward, starsFor, starsForLevel, visualStage } from "@/lib/economy";
import { SHOP, SHOP_BY_ID, SHOP_CATEGORIES } from "@/lib/content/heroes";
import { CONFIG } from "@/lib/config";

const L = CONFIG.levels;
const wallet = (o: Partial<Parameters<typeof buy>[1]> = {}) => ({ coins: 100, owned: [], maxHeroLevel: 10, knownLetters: 22, ...o });

describe("stars and levels", () => {
  it("stars by accuracy, at least one", () => {
    expect(starsFor(0, CONFIG.stars)).toBe(1);
    expect(starsFor(0.8, CONFIG.stars)).toBe(2);
    expect(starsFor(0.9, CONFIG.stars)).toBe(3);
  });
  it("golden mission doubles coins and adds 2 hero stars", () => {
    expect(missionReward(1, false, CONFIG.stars, CONFIG.economy.coinsByStars, 2)).toEqual({ stars: 3, heroStars: 3, coins: 3 });
    expect(missionReward(1, true, CONFIG.stars, CONFIG.economy.coinsByStars, 2)).toEqual({ stars: 3, heroStars: 5, coins: 6 });
  });
  it("level thresholds follow appendix E", () => {
    expect([1, 2, 3, 4, 5, 8].map((l) => starsForLevel(l, L))).toEqual([0, 30, 120, 210, 300, 570]);
    expect(levelFromStars(29, L)).toBe(1);
    expect(levelFromStars(30, L)).toBe(2);
    expect(levelFromStars(119, L)).toBe(2);
    expect(levelFromStars(120, L)).toBe(3);
    expect(levelProgress(75, L)).toBeCloseTo(0.5);
  });
  it("visual change every 5 levels", () => {
    expect([1, 4, 5, 9, 10].map((l) => visualStage(l, L))).toEqual([0, 0, 1, 1, 2]);
  });
});

describe("shop", () => {
  it("buys and lowers the balance", () => {
    expect(buy(SHOP_BY_ID.cape, wallet({ coins: 10 }))).toEqual({ ok: true, coins: 0, owned: ["cape"] });
  });
  it("cannot buy without enough coins; balance never below zero", () => {
    expect(buy(SHOP_BY_ID.cape, wallet({ coins: 9 }))).toEqual({ ok: false, reason: "coins" });
  });
  it("cannot buy a level-locked item", () => {
    expect(buy(SHOP_BY_ID.wings, wallet({ maxHeroLevel: 6 }))).toEqual({ ok: false, reason: "locked" });
    expect(buy(SHOP_BY_ID.wings, wallet({ maxHeroLevel: 7 })).ok).toBe(true);
  });
  it("a milestone lock (still supported) opens with known letters", () => {
    expect(isUnlocked({ knownLetters: 11 }, wallet({ knownLetters: 10 }))).toBe(false);
    expect(isUnlocked({ knownLetters: 11 }, wallet({ knownLetters: 11 }))).toBe(true);
  });
  it("at the start there are several things to buy, and the rest is locked by hero level", () => {
    const start = wallet({ coins: 1000, maxHeroLevel: 1 });
    const open = SHOP.filter((i) => i.price > 0 && isUnlocked(i.lock, start));
    expect(open.length).toBeGreaterThanOrEqual(4);
    for (const i of SHOP) if (i.lock) expect("level" in i.lock, i.id).toBe(true);
  });
  it("5 categories of 10 items: each opens with items to buy, then locks from low level to high", () => {
    expect(SHOP_CATEGORIES).toHaveLength(5);
    for (const c of SHOP_CATEGORIES) {
      const items = SHOP.filter((i) => i.cat === c.id);
      expect(items, c.id).toHaveLength(10);
      const levels = items.map((i) => (i.lock && "level" in i.lock ? i.lock.level : 0));
      expect(levels.filter((l) => l === 0).length, c.id).toBeGreaterThanOrEqual(2);
      expect([...levels].sort((a, b) => a - b), c.id).toEqual(levels);
      for (let i = 1; i < items.length; i++) if (levels[i] === levels[i - 1]) expect(items[i].price).toBeGreaterThanOrEqual(items[i - 1].price);
    }
    expect(SHOP.filter((i) => i.kind !== "hero" && !i.cat)).toEqual([]);
    expect(new Set(SHOP.map((i) => i.id)).size).toBe(SHOP.length);
  });
  it("cannot buy the same item twice", () => {
    const first = buy(SHOP_BY_ID.cape, wallet());
    if (!first.ok) throw new Error();
    expect(buy(SHOP_BY_ID.cape, wallet({ coins: first.coins, owned: first.owned }))).toEqual({ ok: false, reason: "owned" });
  });
});
