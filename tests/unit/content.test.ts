import { describe, expect, it } from "vitest";
import { CONFIG } from "@/lib/config";
import { LETTERS } from "@/lib/content/letters";

describe("words and pictures (SPEC S15)", () => {
  it("every letter has 8 to 20 words", () => {
    for (const l of LETTERS) {
      expect(l.words.length, l.ch).toBeGreaterThanOrEqual(8);
      expect(l.words.length, l.ch).toBeLessThanOrEqual(20);
    }
    expect(LETTERS.map((l) => l.ch).sort()).toEqual([...CONFIG.letters.order].sort());
  });
  it("no picture and no word appears twice", () => {
    for (const key of ["pic", "w"] as const) {
      const all = LETTERS.flatMap((l) => l.words.map((w) => w[key]));
      expect(all.filter((p, i) => all.indexOf(p) !== i)).toEqual([]);
    }
  });
  it("every word starts with its letter, in the letter's main sound", () => {
    for (const l of LETTERS) for (const { w } of l.words) {
      expect(w[0], w).toBe(l.ch);
      const marks = w.slice(1).match(/^[\u0591-\u05C7]*/)![0];
      if ("בכפ".includes(l.ch)) expect(marks, w).toContain("\u05BC"); // dagesh: b, k, p
      if (l.ch === "ש") expect(marks, w).toContain("\u05C1"); // shin, not sin
    }
  });
});
