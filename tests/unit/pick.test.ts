import { describe, expect, it } from "vitest";
import { connectPictures, distractorLetters, dragRounds, findOrder, layout, writeWords } from "@/lib/game/pick";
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

describe("drag the picture to its letter", () => {
  const wordsOf = (ch: string) => LETTER_BY_CH[ch].words.length;
  for (const choices of [2, 3, 4]) it(`${choices} letters: the right one and today's letter are there, the right one moves every round`, () => {
    const slots = new Set<number>();
    const wrong = new Set<string>();
    for (let t = 0; t < 60; t++) {
      const rounds = dragRounds("ר", wordsOf, 5, 3, choices);
      expect(rounds).toHaveLength(5);
      expect(rounds.filter((r) => r.pic.ch === "ר")).toHaveLength(3);
      expect(new Set(rounds.map((r) => r.pic.ch + r.pic.word)).size).toBe(5);
      rounds.forEach((r, i) => {
        expect(new Set(r.letters).size).toBe(choices);
        expect(r.letters).toContain("ר");
        expect(r.letters[r.slot]).toBe(r.pic.ch);
        if (i) expect(r.slot).not.toBe(rounds[i - 1].slot);
        slots.add(r.slot);
        r.letters.filter((c) => c !== r.pic.ch).forEach((c) => wrong.add(c));
      });
    }
    expect(slots.size).toBe(choices);
    expect(wrong.size).toBeGreaterThan(8);
  });
});

describe("words change between missions", () => {
  it("writing: the recorded word first, then all the others in a random order", () => {
    const seen = new Set<number>();
    for (let i = 0; i < 60; i++) {
      const w = writeWords(20);
      expect(w[0]).toBe(0);
      expect(new Set(w).size).toBe(20);
      seen.add(w[1]);
    }
    expect(seen.size).toBeGreaterThan(8);
  });
  it("sound board: different words, no repeats", () => {
    const seen = new Set<number>();
    for (let i = 0; i < 60; i++) {
      const w = findOrder(Array.from({ length: 20 }, (_, j) => j), 6);
      expect(new Set(w).size).toBe(6);
      w.forEach((x) => seen.add(x));
    }
    expect(seen.size).toBe(20);
  });
});
