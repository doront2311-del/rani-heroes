import { describe, expect, it } from "vitest";
import { goldenForDay, isGolden, overSoftLimit, stickerId, tick } from "./session";

describe("session clock", () => {
  it("counts only visible, active time", () => {
    let c = { activeMs: 0, lastInputAt: 0 };
    c = tick(c, 1000, 1000, true);
    expect(c.activeMs).toBe(1000);
    c = tick(c, 2000, 1000, false);
    expect(c.activeMs).toBe(1000);
    const idle = tick(c, 5 * 60_000, 1000, true);
    expect(idle.idle).toBe(true);
    expect(idle.activeMs).toBe(1000);
  });
  it("soft limit with extension", () => {
    expect(overSoftLimit(14 * 60_000, 15)).toBe(false);
    expect(overSoftLimit(15 * 60_000, 15)).toBe(true);
    expect(overSoftLimit(16 * 60_000, 15, 5)).toBe(false);
  });
});

describe("golden missions", () => {
  const W = ["letters", "numbers"];
  const pick = (w: string) => (w === "letters" ? "ר" : "3");
  it("picks one per world on a new day", () => {
    const g = goldenForDay({ day: "", items: {}, done: [] }, "D1", pick, W);
    expect(g).toEqual({ day: "D1", items: { letters: "ר", numbers: "3" }, done: [] });
    expect(isGolden(g, "letters", "ר")).toBe(true);
    expect(isGolden(g, "letters", "ו")).toBe(false);
  });
  it("same day keeps picks and done list", () => {
    const g = { day: "D1", items: { letters: "ו", numbers: "1" }, done: ["letters"] };
    expect(goldenForDay(g, "D1", pick, W)).toEqual(g);
    expect(isGolden(g, "letters", "ו")).toBe(false);
  });
  it("an unfinished golden mission stays the next day; finished ones are re-picked", () => {
    const g = { day: "D1", items: { letters: "ו", numbers: "1" }, done: ["numbers"] };
    expect(goldenForDay(g, "D2", pick, W)).toEqual({ day: "D2", items: { letters: "ו", numbers: "3" }, done: [] });
  });
  it("sticker ids", () => {
    expect(stickerId("letters", "ו")).toBe("letters:ו");
    expect(stickerId("letters", "ו", true)).toBe("gold:letters:ו");
  });
});
