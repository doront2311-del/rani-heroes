import { describe, expect, it } from "vitest";
import { checkTrace, mirrorX, resample } from "@/lib/trace";
import { LETTER_BY_CH, type Pt } from "@/lib/content/letters";
import { CONFIG } from "@/lib/config";

const opts = (level: 1 | 2 | 3) => ({
  level,
  tolerance: CONFIG.trace.tolerance[level - 1],
  minCoverage: CONFIG.trace.minCoverage[level - 1],
  minPrecision: CONFIG.trace.minPrecision,
  minStrokeCoverage: CONFIG.trace.minStrokeCoverage,
  mirrorMargin: CONFIG.trace.mirrorMargin,
});
const strokes = (ch: string) => LETTER_BY_CH[ch].strokes;
// Deterministic wobble.
const wobble = (lines: Pt[][], amp: number) =>
  lines.map((l) => resample(l, 3).map(([x, y], i) => [x + Math.sin(i * 1.7) * amp, y + Math.cos(i * 2.3) * amp] as Pt));

describe("checkTrace", () => {
  it("accepts a perfect drawing at every level", () => {
    for (const level of [1, 2, 3] as const) {
      const r = checkTrace(strokes("ר"), strokes("ר"), opts(level));
      expect(r.result).toBe("ok");
      expect(r.score).toBeGreaterThan(0.95);
    }
  });

  it("accepts a shaky drawing inside the tolerance", () => {
    const r = checkTrace(strokes("ב"), wobble(strokes("ב"), 5), opts(3));
    expect(r.result).toBe("ok");
  });

  it("rejects a drawing outside the tolerance", () => {
    const shifted = strokes("ד").map((l) => l.map(([x, y]) => [x, y + 25] as Pt));
    expect(checkTrace(strokes("ד"), shifted, opts(1)).result).toBe("fail");
  });

  it("blank writing: accepts the right shape at another size and place", () => {
    const small = (lines: Pt[][]) => lines.map((l) => l.map(([x, y]) => [10 + x * 0.45, 45 + y * 0.45] as Pt));
    const big = (lines: Pt[][]) => lines.map((l) => l.map(([x, y]) => [x * 1.3 - 20, y * 1.3 - 15] as Pt));
    for (const ch of ["ו", "ר", "ד", "ה", "ש", "ל"]) {
      expect(checkTrace(strokes(ch), small(strokes(ch)), opts(1)).result).toBe("fail");
      expect(checkTrace(strokes(ch), small(strokes(ch)), { ...opts(3), scaleFree: true }).result).toBe("ok");
      expect(checkTrace(strokes(ch), big(wobble(strokes(ch), 3)), { ...opts(2), scaleFree: true }).result).toBe("ok");
    }
  });

  it("blank writing: still rejects a different letter, a stretched shape or a dot", () => {
    expect(checkTrace(strokes("ה"), strokes("ר"), { ...opts(1), scaleFree: true }).result).toBe("fail");
    expect(checkTrace(strokes("ש"), strokes("ו"), { ...opts(1), scaleFree: true }).result).toBe("fail");
    const squashed = strokes("ר").map((l) => l.map(([x, y]) => [x, 20 + (y - 20) * 0.3] as Pt));
    expect(checkTrace(strokes("ר"), squashed, { ...opts(2), scaleFree: true }).result).toBe("fail");
    expect(checkTrace(strokes("ו"), [[[50, 50], [52, 53]]], { ...opts(1), scaleFree: true }).result).toBe("fail");
  });

  it("ד and ר are different letters (the roof of ד runs past its leg)", () => {
    for (const level of [1, 2, 3] as const) expect(checkTrace(strokes("ד"), strokes("ר"), { ...opts(level), scaleFree: true }).result).toBe("fail");
    expect(checkTrace(strokes("ד"), strokes("ר"), opts(3)).result).toBe("fail");
    expect(checkTrace(strokes("ר"), strokes("ד"), opts(3)).result).toBe("fail");
  });

  it("rejects a partial drawing", () => {
    const half = [strokes("ה")[0]];
    const r = checkTrace(strokes("ה"), half, opts(1));
    expect(r.result).toBe("fail");
    expect(r.coverage).toBeLessThan(0.8);
  });

  it("rejects scribbling over the whole box", () => {
    const scribble: Pt[][] = [];
    for (let y = 5; y <= 95; y += 6) scribble.push([[5, y], [95, y]]);
    expect(checkTrace(strokes("ר"), scribble, opts(1)).result).toBe("fail");
  });

  it("wrong stroke order: fails level 3, passes level 2 with a hint", () => {
    const reversed = [...strokes("ה")].reverse();
    expect(checkTrace(strokes("ה"), reversed, opts(3))).toMatchObject({ result: "fail", orderOk: false });
    expect(checkTrace(strokes("ה"), reversed, opts(2))).toMatchObject({ result: "ok", directionHint: true });
    expect(checkTrace(strokes("ה"), reversed, opts(1))).toMatchObject({ result: "ok", directionHint: false });
  });

  it("wrong direction: fails level 3, passes level 1", () => {
    const backwards = strokes("ר").map((l) => [...l].reverse());
    expect(checkTrace(strokes("ר"), backwards, opts(3))).toMatchObject({ result: "fail", directionOk: false });
    expect(checkTrace(strokes("ר"), backwards, opts(1)).result).toBe("ok");
  });

  it("detects a mirrored letter", () => {
    const r = checkTrace(strokes("ר"), mirrorX(strokes("ר")), opts(1));
    expect(r.result).toBe("mirrored");
  });

  it("does not call a symmetric letter mirrored", () => {
    expect(checkTrace(strokes("ס"), strokes("ס"), opts(3)).result).toBe("ok");
  });

  it("empty ink fails", () => {
    expect(checkTrace(strokes("ו"), [], opts(1)).result).toBe("fail");
  });

  it("every letter's own template passes level 3", () => {
    for (const ch of CONFIG.letters.order) expect(checkTrace(strokes(ch), strokes(ch), opts(3)).result, ch).toBe("ok");
  });
});
