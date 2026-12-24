import { describe, expect, it } from "vitest";
import { applyBuy, applyMission, applySessionBonus, ensureGolden, heroLevel, initialState, maxHeroLevel, selectHero, toggleWear } from "@/lib/game/state";
import { HERO_ROSTER } from "@/lib/content/heroes";

const D1 = "2026-12-20", D2 = "2026-12-21";
const mission = (o = {}) => ({ world: "letters" as const, game: "catch" as const, item: "ו", accuracy: 1, golden: false, outcomes: [{ kind: "recognition" as const, item: "ו", firstTry: true }], ...o });

describe("game state", () => {
  it("stars go only to the active hero", () => {
    let s = { ...initialState(), coins: 100 };
    s = applyBuy(s, `hero:${HERO_ROSTER[1]}`).state; // locked at level 2 → fails
    expect(s.heroes[HERO_ROSTER[1]]).toBeUndefined();
    s = { ...s, heroes: { ...s.heroes, [HERO_ROSTER[0]]: { stars: 30 } } };
    s = applyBuy(s, `hero:${HERO_ROSTER[1]}`).state;
    s = selectHero(s, HERO_ROSTER[1]);
    s = applyMission(s, mission(), D1).state;
    expect(s.heroes[HERO_ROSTER[1]]!.stars).toBe(3);
    expect(s.heroes[HERO_ROSTER[0]]!.stars).toBe(30);
  });
  it("shop locks use the highest level among heroes, so a new hero does not relock items", () => {
    let s = { ...initialState(), coins: 100, heroes: { [HERO_ROSTER[0]]: { stars: 120 } } };
    s = applyBuy(s, `hero:${HERO_ROSTER[1]}`).state;
    s = selectHero(s, HERO_ROSTER[1]);
    expect(heroLevel(s, HERO_ROSTER[1])).toBe(1);
    expect(maxHeroLevel(s)).toBe(3);
    expect(applyBuy(s, "cape_bolt").result.ok).toBe(true); // locked at level 3
  });
  it("a mission adds coins, stars and records the outcome", () => {
    const r = applyMission(initialState(), mission(), D1);
    expect(r.state.coins).toBe(3);
    expect(r.state.letters["ו"].state).toBe("practicing");
    expect(r.masteryChanges).toEqual([{ item: "ו", from: "new", to: "practicing" }]);
  });
  it("golden mission: done, sticker, kept until done", () => {
    let s = ensureGolden(initialState(), D1);
    expect(s.golden.letters).toEqual({ day: D1, item: "ו", done: false });
    s = ensureGolden(s, D2); // not done → carried over
    expect(s.golden.letters!.done).toBe(false);
    const r = applyMission(s, mission({ golden: true }), D2);
    expect(r.state.golden.letters!.done).toBe(true);
    expect(r.state.goldenStickers).toEqual([`${D2}:ו`]);
    expect(r.reward.coins).toBe(6);
  });
  it("session bonus adds 5 stars and can level up", () => {
    const s = { ...initialState(), heroes: { [HERO_ROSTER[0]]: { stars: 27 } } };
    const r = applySessionBonus(s);
    expect(r.levelBefore).toBe(1);
    expect(r.levelAfter).toBe(2);
  });
  it("wear only owned items", () => {
    let s = toggleWear(initialState(), "cape");
    expect(s.worn).toEqual([]);
    s = applyBuy({ ...s, coins: 10 }, "cape").state;
    s = toggleWear(s, "cape");
    expect(s.worn).toEqual(["cape"]);
  });
  it("the hero wears one item per category: a new cape replaces the old one", () => {
    let s = { ...initialState(), coins: 100 };
    for (const id of ["cape", "cape_blue", "mask"]) s = applyBuy(s, id).state;
    s = toggleWear(toggleWear(s, "cape"), "mask");
    expect(s.worn).toEqual(["cape", "mask"]);
    s = toggleWear(s, "cape_blue");
    expect(s.worn).toEqual(["mask", "cape_blue"]);
    s = toggleWear(s, "cape_blue");
    expect(s.worn).toEqual(["mask"]);
  });
  it("a double buy does not charge twice", () => {
    let s = { ...initialState(), coins: 15 };
    s = applyBuy(s, "cape").state;
    const second = applyBuy(s, "cape");
    expect(second.result.ok).toBe(false);
    expect(second.state.coins).toBe(5);
  });
});
