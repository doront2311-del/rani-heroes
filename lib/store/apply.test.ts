import { describe, expect, it } from "vitest";
import { applyMission, applySessionEnd, type FinishedMission } from "./apply";
import { defaultState } from "./schema";

let n = 0;
const ids = () => `r${++n}`;
const mission = (over: Partial<FinishedMission> = {}): FinishedMission => ({
  missionId: "m1", world: "letters", todayItem: "ו", game: "picquiz", level: 1, golden: false, accuracy: 1, stars: 3,
  outcomes: [
    { firstTry: true, wrong: 0, item: "ו", skill: "recog" },
    { firstTry: false, wrong: 1, item: "ו", skill: "recog" },
  ],
  ts: 1, day: "2026-12-01", ...over,
});

describe("applyMission", () => {
  it("records one result per item and updates progress, coins, stars, level streak", () => {
    const out = applyMission(defaultState(), {}, mission(), ids);
    expect(out.results).toHaveLength(2);
    expect(new Set(out.results.map((r) => r.id)).size).toBe(2);
    expect(out.progress).toHaveLength(1);
    expect(out.progress[0]).toMatchObject({ id: "letters:ו", state: "practicing", attempts: 2, firstTry: 1 });
    expect(out.changes).toEqual([{ id: "letters:ו", from: "new", to: "practicing" }]);
    expect(out.state.coins).toBe(3);
    expect(out.state.heroes.sufa.stars).toBe(3);
    expect(out.state.gameLevels["letters:picquiz"]).toEqual({ level: 1, good: 1, hard: 0 });
  });

  it("credits a mission only once", () => {
    const first = applyMission(defaultState(), {}, mission(), ids);
    const again = applyMission(first.state, {}, mission(), ids);
    expect(again.credited).toBe(false);
    expect(again.state.coins).toBe(3);
    expect(again.results).toEqual([]);
  });

  it("golden doubles coins, adds 2 stars, marks the world done and gives a special sticker", () => {
    const out = applyMission(defaultState(), {}, mission({ golden: true }), ids);
    expect(out.state.coins).toBe(6);
    expect(out.state.heroes.sufa.stars).toBe(5);
    expect(out.goldenDone).toBe(true);
    expect(out.state.golden.done).toEqual(["letters"]);
    expect(out.newStickers).toEqual(["letters:ו", "gold:letters:ו"]);
  });

  it("a sticker is earned once", () => {
    const a = applyMission(defaultState(), {}, mission(), ids);
    const b = applyMission(a.state, {}, mission({ missionId: "m2" }), ids);
    expect(a.newStickers).toEqual(["letters:ו"]);
    expect(b.newStickers).toEqual([]);
  });

  it("session bonus: +5 stars to the active hero, once per session", () => {
    const a = applySessionEnd(defaultState(), "s1");
    expect(a.bonus).toBe(5);
    expect(a.state.heroes.sufa.stars).toBe(5);
    const b = applySessionEnd(a.state, "s1");
    expect(b.bonus).toBe(0);
    expect(b.state.heroes.sufa.stars).toBe(5);
  });

  it("writing marks today as written", () => {
    const out = applyMission(defaultState(), {}, mission({ game: "trace", outcomes: [{ firstTry: true, wrong: 0, item: "ו", skill: "write", unaided: false }] }), ids);
    expect(out.state.lastWriteDay).toBe("2026-12-01");
  });

  it("track world updates no item progress but opens the next track", () => {
    const out = applyMission(defaultState(), {}, mission({ world: "track", game: "track", outcomes: [{ firstTry: true, wrong: 0, item: "3", skill: "none", score: 0.8 }] }), ids);
    expect(out.progress).toEqual([]);
    expect(out.state.trackCleared).toBe(3);
  });
});
