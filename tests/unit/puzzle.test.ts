import { describe, expect, it } from "vitest";
import { CONFIG } from "@/lib/config";
import { LETTERS, type Pt } from "@/lib/content/letters";
import { distractorLetters } from "@/lib/game/pick";
import { center, cutLetter, distractorPieces, dropPiece, lineLength, sameShape, splitAt } from "@/lib/game/puzzle";

const { minPiece, snap, sameTol, differTol, piecesByLevel } = CONFIG.puzzle;
const total = (ls: Pt[][]) => ls.reduce((s, l) => s + lineLength(l), 0);
const cut = (ch: string, n: number) => cutLetter(LETTERS.find((l) => l.ch === ch)!.strokes, n, minPiece);
const others = (ch: string) => distractorLetters(ch, 21).map((c) => LETTERS.find((l) => l.ch === c)!.strokes);

describe("letter puzzle", () => {
  it("splits a line at a distance and keeps its corners", () => {
    expect(splitAt([[0, 0], [10, 0], [10, 10]], 15)).toEqual([[[0, 0], [10, 0], [10, 5]], [[10, 5], [10, 10]]]);
    expect(splitAt([[0, 0], [10, 0], [10, 10]], 10)).toEqual([[[0, 0], [10, 0]], [[10, 0], [10, 10]]]);
  });
  it("every letter, at every level: at least 2 pieces, none tiny, together the whole letter", () => {
    for (const l of LETTERS) for (const n of Object.values(piecesByLevel)) for (let t = 0; t < 20; t++) {
      const p = cutLetter(l.strokes, n, minPiece);
      expect(p.length, l.ch).toBeGreaterThanOrEqual(2);
      expect(p.length, l.ch).toBeLessThanOrEqual(Math.max(n, l.strokes.length));
      expect(total(p)).toBeCloseTo(total(l.strokes), 1);
      if (l.strokes.length < 2) for (const x of p) expect(lineLength(x)).toBeGreaterThanOrEqual(minPiece - 0.01);
    }
  });
  it("cuts are not the same every time", () => {
    expect(new Set(Array.from({ length: 20 }, () => JSON.stringify(cut("ר", 3)))).size).toBeGreaterThan(5);
  });
  it("pieces of the same shape can take each other's place; different ones cannot", () => {
    const a: Pt[] = [[10, 10], [10, 40]], b: Pt[] = [[60, 90], [60, 58]], c: Pt[] = [[10, 10], [40, 10]];
    expect(sameShape(a, b, sameTol)).toBe(true); // also when drawn the other way
    expect(sameShape(a, c, sameTol)).toBe(false);
  });
  it("every piece dropped on its own place fits", () => {
    for (const l of LETTERS) for (let t = 0; t < 10; t++) {
      const slots = cutLetter(l.strokes, 4, minPiece);
      slots.forEach((s) => expect(dropPiece(s, center(s), slots, [], snap, sameTol).kind).toBe("fit"));
    }
  });
  it("far from every place: nothing; on a place it does not fit: wrong; a filled place is skipped", () => {
    const slots: Pt[][] = [[[10, 10], [10, 40]], [[60, 80], [90, 80]]];
    expect(dropPiece(slots[0], [200, 200], slots, [], snap, sameTol)).toEqual({ kind: "none" });
    expect(dropPiece(slots[0], [75, 80], slots, [], snap, sameTol)).toEqual({ kind: "wrong", slot: 1 });
    expect(dropPiece(slots[0], [10, 25], slots, [0], snap, sameTol)).toEqual({ kind: "none" });
  });
  it("extra pieces fit nowhere, differ from each other, and vary", () => {
    const seen = new Set<string>();
    for (const l of LETTERS) for (let t = 0; t < 20; t++) {
      const slots = cutLetter(l.strokes, 4, minPiece);
      const extra = distractorPieces(slots, others(l.ch), 2, minPiece, differTol);
      expect(extra.length, l.ch).toBeGreaterThan(0);
      for (const e of extra) for (const s of slots) expect(dropPiece(e, center(s), slots, [], snap, sameTol).kind).toBe("wrong");
      if (extra.length === 2) expect(sameShape(extra[0], extra[1], differTol)).toBe(false);
      if (l.ch === "ו") extra.forEach((e) => seen.add(JSON.stringify(e)));
    }
    expect(seen.size).toBeGreaterThan(8);
  });
});
