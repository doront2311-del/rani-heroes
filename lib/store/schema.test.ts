import { describe, expect, it } from "vitest";
import { defaultState, migrate, SCHEMA_VERSION } from "./schema";

describe("migrate", () => {
  it("empty or broken input gives the default state", () => {
    expect(migrate(undefined)).toEqual(defaultState());
    expect(migrate("junk")).toEqual(defaultState());
  });
  it("keeps progress and fills new fields", () => {
    const old = { schema: 0, coins: 42, owned: ["cape"], heroes: { sufa: { stars: 77 } }, gameLevels: { "letters:trace": { level: 2, good: 1, hard: 0 } } };
    const m = migrate(old);
    expect(m.schema).toBe(SCHEMA_VERSION);
    expect(m.coins).toBe(42);
    expect(m.owned).toEqual(["cape"]);
    expect(m.heroes.sufa.stars).toBe(77);
    expect(m.gameLevels["letters:trace"].level).toBe(2);
    expect(m.settings.voiceOnButtons).toBe(true);
    expect(m.creditedMissions).toEqual([]);
  });
  it("never lets the balance be negative", () => {
    expect(migrate({ coins: -5 }).coins).toBe(0);
  });
  it("keeps unknown fields from a newer version", () => {
    expect((migrate({ futureThing: 1 }) as unknown as { futureThing: number }).futureThing).toBe(1);
  });
  it("falls back to the free hero if the active one is gone", () => {
    expect(migrate({ activeHero: "nobody" }).activeHero).toBe("sufa");
  });

  it("adds parent overrides and custom words to older saves without losing progress", () => {
    const old = { coins: 40, owned: ["cape"], heroes: { sufa: { stars: 70 } } };
    const m = migrate(old);
    expect(m.parent).toEqual({ closedWorlds: [], openLetters: [], closedLetters: [] });
    expect(m.customWords).toEqual([]);
    expect(m.coins).toBe(40);
    expect(m.heroes.sufa.stars).toBe(70);
    const kept = migrate({ ...old, parent: { closedWorlds: ["english"] }, customWords: [{ id: "w1", letter: "ס", say: "סבתא", pic: "👵" }, null] });
    expect(kept.parent.closedWorlds).toEqual(["english"]);
    expect(kept.parent.openLetters).toEqual([]);
    expect(kept.customWords).toHaveLength(1);
  });
});
