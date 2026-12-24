import { describe, expect, it } from "vitest";
import { connectPictures, distractorLetters, layout } from "@/lib/game/pick";
import { LETTER_BY_CH } from "@/lib/content/letters";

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

describe("draw-a-line pictures", () => {
  const wordsOf = (ch: string) => LETTER_BY_CH[ch].words.length;
  it("6 pictures: 3 different words of the letter, 3 from 3 different other letters", () => {
    for (let t = 0; t < 50; t++) {
      const pics = connectPictures("ר", wordsOf, 6, 3);
      expect(pics).toHaveLength(6);
      const own = pics.filter((p) => p.ch === "ר");
      expect(own).toHaveLength(3);
      expect(new Set(own.map((p) => p.word)).size).toBe(3);
      const others = pics.filter((p) => p.ch !== "ר").map((p) => p.ch);
      expect(new Set(others).size).toBe(3);
      for (const p of pics) expect(p.word).toBeLessThan(wordsOf(p.ch));
    }
  });
  it("the letter's pictures move around", () => {
    const firsts = new Set(Array.from({ length: 40 }, () => connectPictures("ר", wordsOf, 6, 3).findIndex((p) => p.ch === "ר")));
    expect(firsts.size).toBeGreaterThan(2);
  });
});
