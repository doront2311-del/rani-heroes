import { describe, expect, it } from "vitest";
import { distractorLetters, layout } from "@/lib/game/pick";

describe("bubble choices", () => {
  it("never includes the target, never repeats a letter", () => {
    for (let i = 0; i < 200; i++) {
      const d = distractorLetters("ו", 5);
      expect(d).not.toContain("ו");
      expect(new Set(d).size).toBe(5);
    }
  });
  it("distractors vary: many different letters appear next to the same target", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 100; i++) distractorLetters("ו", 3).forEach((c) => seen.add(c));
    expect(seen.size).toBeGreaterThan(8);
  });
  it("the target changes slot between items and lands in every slot over time", () => {
    let last: number | null = null;
    const slots = new Set<number>();
    for (let i = 0; i < 200; i++) {
      const pos = layout(4, 1, last);
      if (last !== null) expect(pos[1].slot).not.toBe(last);
      last = pos[1].slot;
      slots.add(last);
    }
    expect(slots.size).toBe(4);
  });
});
