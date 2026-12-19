import { describe, expect, it } from "vitest";
import { SHOP } from "@/config/shop";
import {
  buy, canBuy, grant, coinsFor, isUnlocked, levelFromStars, levelProgress, lookTier, maxHeroLevel,
  missionStars, selectHero, starsForLevel, toggleGear, type Wallet,
} from ".";

const wallet = (over: Partial<Wallet> = {}): Wallet => ({
  coins: 0, heroes: { sufa: { stars: 0 } }, owned: [], activeHero: "sufa", equipped: {}, ...over,
});

describe("coins and stars", () => {
  it("maps stars to coins, golden doubles, odd input clamps", () => {
    expect([1, 2, 3].map((s) => coinsFor(s, false))).toEqual([1, 2, 3]);
    expect(coinsFor(3, true)).toBe(6);
    expect(coinsFor(0, false)).toBe(1);
    expect(coinsFor(9, false)).toBe(3);
  });
  it("golden adds 2 stars", () => {
    expect(missionStars(2, false)).toBe(2);
    expect(missionStars(2, true)).toBe(4);
  });
});

describe("hero levels (appendix E)", () => {
  it("thresholds 30, 120, 210, 300 ...", () => {
    expect(levelFromStars(0)).toBe(1);
    expect(levelFromStars(29)).toBe(1);
    expect(levelFromStars(30)).toBe(2);
    expect(levelFromStars(119)).toBe(2);
    expect(levelFromStars(120)).toBe(3);
    expect(levelFromStars(300)).toBe(5);
    expect(levelFromStars(570)).toBe(8);
    expect([2, 3, 4, 5].map((l) => starsForLevel(l))).toEqual([30, 120, 210, 300]);
  });
  it("progress inside a level and the 'almost' hint at 80%", () => {
    expect(levelProgress(15)).toEqual({ level: 1, frac: 0.5, near: false });
    expect(levelProgress(24).near).toBe(true);
    expect(levelProgress(30).frac).toBe(0);
  });
  it("look changes every 5 levels", () => {
    expect([1, 4, 5, 9, 10].map((l) => lookTier(l))).toEqual([0, 0, 1, 1, 2]);
  });
  it("locks use the highest level among heroes", () => {
    const w = wallet({ heroes: { sufa: { stars: 300 }, nitzotz: { stars: 0 } }, activeHero: "nitzotz" });
    expect(maxHeroLevel(w)).toBe(5);
    const wings = SHOP.find((i) => i.id === "wings")!;
    expect(isUnlocked(wings, maxHeroLevel(w), 0)).toBe(true);
  });
});

describe("buying", () => {
  it("cannot buy without enough bolts", () => {
    const w = wallet({ coins: 9 });
    expect(canBuy(w, "cape", 0)).toBe("poor");
    const out = buy(w, "cape", 0);
    expect(out.result).toBe("poor");
    expect(out.wallet).toBe(w);
  });
  it("cannot buy a locked item, even with bolts, even calling buy directly", () => {
    const w = wallet({ coins: 100 });
    expect(buy(w, "glasses", 0).result).toBe("locked"); // needs level 2
    expect(buy(w, "crown", 10).result).toBe("locked"); // needs 11 known letters
    expect(buy(w, "crown", 11).result).toBe("ok");
  });
  it("buys once: a double tap does not charge twice", () => {
    const w = wallet({ coins: 25 });
    const first = buy(w, "cape", 0);
    expect(first.result).toBe("ok");
    expect(first.wallet.coins).toBe(15);
    const second = buy(first.wallet, "cape", 0);
    expect(second.result).toBe("owned");
    expect(second.wallet.coins).toBe(15);
  });
  it("balance never goes below zero", () => {
    const w = wallet({ coins: 10 });
    const a = buy(w, "cape", 0).wallet;
    expect(a.coins).toBe(0);
    expect(buy(a, "mask", 0).result).toBe("poor");
  });
  it("buying a hero adds it at level 1; stars stay per hero", () => {
    const w = wallet({ coins: 30, heroes: { sufa: { stars: 30 } } });
    const out = buy(w, "hero_nitzotz", 0).wallet;
    expect(out.heroes.nitzotz).toEqual({ stars: 0 });
    expect(out.heroes.sufa.stars).toBe(30);
    expect(selectHero(out, "nitzotz").activeHero).toBe("nitzotz");
    expect(selectHero(out, "zarkor").activeHero).toBe("sufa");
  });
  it("unknown items are refused", () => {
    expect(buy(wallet({ coins: 99 }), "nope", 0).result).toBe("unknown");
  });
});

describe("gear", () => {
  it("wears owned gear only, one per slot", () => {
    let w = wallet({ owned: ["cape", "gold_cape", "mask"] });
    w = toggleGear(w, "sufa", "cape");
    w = toggleGear(w, "sufa", "mask");
    expect(w.equipped.sufa).toEqual(["cape", "mask"]);
    w = toggleGear(w, "sufa", "gold_cape");
    expect(w.equipped.sufa).toEqual(["mask", "gold_cape"]);
    w = toggleGear(w, "sufa", "mask");
    expect(w.equipped.sufa).toEqual(["gold_cape"]);
    expect(toggleGear(w, "sufa", "wings")).toBe(w); // not owned
  });
});

describe("grant (parent)", () => {
  const w = { coins: 5, heroes: { sufa: { stars: 3 } }, owned: [], activeHero: "sufa", equipped: {} };
  it("adds bolts and stars to the active hero only", () => {
    const g = grant(w, 10, 20);
    expect(g.coins).toBe(15);
    expect(g.heroes.sufa.stars).toBe(23);
  });
  it("never goes below zero", () => {
    const g = grant(w, -50, -50);
    expect(g.coins).toBe(0);
    expect(g.heroes.sufa.stars).toBe(0);
  });
});
