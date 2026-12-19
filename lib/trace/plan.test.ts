import { describe, expect, it } from "vitest";
import { canDraw, easier, stageFor, type Stage } from "./plan";

const plan: Stage[] = ["dots", "ghost", "ghost", "blank"];

describe("stageFor", () => {
  it("follows the plan for 4 rounds", () => {
    expect([0, 1, 2, 3].map((i) => stageFor(i, 4, plan))).toEqual(plan);
  });
  it("last round is blank for any length", () => {
    for (const n of [1, 2, 5, 6]) expect(stageFor(n - 1, n, plan)).toBe("blank");
  });
  it("starts with dots for longer missions", () => {
    expect(stageFor(0, 6, plan)).toBe("dots");
    expect(stageFor(3, 6, plan)).toBe("ghost");
  });
});

describe("canDraw", () => {
  it("pen draws, palm/finger does not by default", () => {
    expect(canDraw("pen", false)).toBe(true);
    expect(canDraw("touch", false)).toBe(false);
    expect(canDraw("touch", true)).toBe(true);
    expect(canDraw("mouse", false)).toBe(false);
  });
});

describe("easier", () => {
  it("steps the guide down", () => {
    expect(easier("blank")).toBe("ghost");
    expect(easier("ghost")).toBe("dots");
  });
});
