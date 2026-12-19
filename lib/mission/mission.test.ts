import { describe, expect, it } from "vitest";
import { accuracy, assistFor, missionLength, seeded, shuffle, starsFor } from ".";

describe("mission rules", () => {
  it("escalates help: retry, hint, together", () => {
    expect([0, 1, 2, 3, 7].map(assistFor)).toEqual(["none", "retry", "hint", "together", "together"]);
  });
  it("accuracy counts first-try answers only", () => {
    expect(accuracy([])).toBe(0);
    expect(accuracy([{ firstTry: true, wrong: 0 }, { firstTry: false, wrong: 2 }])).toBe(0.5);
    expect(accuracy([{ firstTry: true, wrong: 0, score: 0.6 }])).toBe(0.6);
  });
  it("stars: never zero for a finished mission", () => {
    expect(starsFor(0)).toBe(1);
    expect(starsFor(0.75)).toBe(2);
    expect(starsFor(0.9)).toBe(3);
    expect(starsFor(1)).toBe(3);
  });
  it("mission length stays in range", () => {
    expect(missionLength(0)).toBe(4);
    expect(missionLength(0.999)).toBe(6);
  });
  it("shuffle keeps all items and is deterministic per seed", () => {
    const a = shuffle([1, 2, 3, 4, 5], seeded(1));
    expect([...a].sort()).toEqual([1, 2, 3, 4, 5]);
    expect(shuffle([1, 2, 3, 4, 5], seeded(1))).toEqual(a);
  });
});
