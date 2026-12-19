import { describe, expect, it } from "vitest";
import { seeded } from "@/lib/mission";
import { dieMax, makeAddition, rollDie } from "./math";

describe("makeAddition", () => {
  it("1000 problems: sum ≤ 10, parts ≥ 1, 3 distinct options containing the sum", () => {
    const r = seeded(7);
    for (let i = 0; i < 1000; i++) {
      const p = makeAddition(r);
      expect(p.a).toBeGreaterThanOrEqual(1);
      expect(p.b).toBeGreaterThanOrEqual(1);
      expect(p.a + p.b).toBe(p.sum);
      expect(p.sum).toBeLessThanOrEqual(10);
      expect(new Set(p.options).size).toBe(3);
      expect(p.options).toContain(p.sum);
      for (const o of p.options) expect(o >= 1 && o <= 10).toBe(true);
    }
  });
  it("only uses recorded problems (a + b ≤ 10)", () => {
    const r = seeded(3);
    const seen = new Set<string>();
    for (let i = 0; i < 2000; i++) {
      const p = makeAddition(r);
      seen.add(`${p.a}+${p.b}`);
    }
    expect(seen.size).toBe(45);
  });
});

describe("die", () => {
  it("rolls within the level's range", () => {
    const r = seeded(1);
    for (const lvl of [1, 2, 3]) for (let i = 0; i < 200; i++) {
      const v = rollDie(r, lvl);
      expect(v >= 1 && v <= dieMax(lvl)).toBe(true);
    }
  });
});
