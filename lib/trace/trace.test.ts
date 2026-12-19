import { describe, expect, it } from "vitest";
import { GAME } from "@/config/game";
import { LETTERS } from "@/config/letters";
import { NUMBERS } from "@/config/numbers";
import { checkTrace, mirrorStrokes, resample, starsFromScore, type Stroke } from "./index";

const P = GAME.trace;

// Deterministic pseudo-random noise so tests are stable.
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}
const shake = (strokes: Stroke[], amp: number, seed = 1): Stroke[] => {
  const r = rng(seed);
  return strokes.map((s) => resample(s, 3).map(([x, y]) => [x + (r() - 0.5) * 2 * amp, y + (r() - 0.5) * 2 * amp] as const));
};
const shift = (strokes: Stroke[], dx: number, dy: number): Stroke[] =>
  strokes.map((s) => s.map(([x, y]) => [x + dx, y + dy] as const));
const reverseEach = (strokes: Stroke[]): Stroke[] => strokes.map((s) => [...s].reverse());

const resh = LETTERS["ר"].strokes as Stroke[];
const tav = LETTERS["ת"].strokes as Stroke[];
const three = NUMBERS[3].strokes as Stroke[];

describe("checkTrace", () => {
  it("perfect drawing passes at every level with a high score", () => {
    for (const level of [1, 2, 3] as const) {
      const c = checkTrace(tav, tav, level, P);
      expect(c.result).toBe("ok");
      expect(c.score).toBeGreaterThan(0.95);
      expect(c.hint).toBeNull();
    }
  });

  it("every letter and number passes against itself at level 3", () => {
    const all = [...Object.values(LETTERS), ...Object.values(NUMBERS)];
    for (const d of all) {
      const c = checkTrace(d.strokes as Stroke[], d.strokes as Stroke[], 3, P);
      expect(c.result, JSON.stringify(d.strokes[0][0])).toBe("ok");
    }
  });

  it("shaky drawing within tolerance passes", () => {
    const c = checkTrace(tav, shake(tav, 5), 3, P);
    expect(c.result).toBe("ok");
  });

  it("drawing far outside the tolerance fails", () => {
    const c = checkTrace(tav, shift(tav, 25, 0), 1, P);
    expect(c.result).toBe("fail");
    expect(c.hint).toBe("coverage");
  });

  it("scribbling over the shape fails on stray ink", () => {
    const r = rng(7);
    const scribble: Stroke[] = [Array.from({ length: 200 }, () => [r() * 100, r() * 100] as const)];
    const c = checkTrace(resh, [...resh, ...scribble], 1, P);
    expect(c.result).toBe("fail");
    expect(c.hint).toBe("stray");
  });

  it("wrong stroke order fails at level 3, passes at level 1", () => {
    const swapped = [tav[1], tav[0]];
    expect(checkTrace(tav, swapped, 3, P)).toMatchObject({ result: "fail", hint: "order", orderOk: false });
    expect(checkTrace(tav, swapped, 1, P).result).toBe("ok");
  });

  it("wrong direction fails at level 3, is a gentle hint at level 2", () => {
    const rev = reverseEach(tav);
    expect(checkTrace(tav, rev, 3, P)).toMatchObject({ result: "fail", hint: "direction", directionOk: false });
    expect(checkTrace(tav, rev, 2, P)).toMatchObject({ result: "ok", hint: "direction" });
    expect(checkTrace(tav, rev, 1, P)).toMatchObject({ result: "ok", hint: null });
  });

  it("closed loop (samekh) drawn in its direction is ok", () => {
    const s = LETTERS["ס"].strokes as Stroke[];
    expect(checkTrace(s, s, 3, P).result).toBe("ok");
  });

  it("a mirrored 3 is reported as mirrored, not ok or fail", () => {
    const c = checkTrace(three, mirrorStrokes(three), 1, P);
    expect(c.result).toBe("mirrored");
    expect(c.hint).toBe("mirror");
  });

  it("a mirrored resh is reported as mirrored", () => {
    expect(checkTrace(resh, mirrorStrokes(resh), 2, P).result).toBe("mirrored");
  });

  it("partial drawing fails on coverage", () => {
    const half: Stroke[] = [tav[0]];
    const c = checkTrace(tav, half, 1, P);
    expect(c.result).toBe("fail");
    expect(c.coverage).toBeLessThan(0.7);
  });

  it("empty drawing fails", () => {
    expect(checkTrace(tav, [], 1, P).result).toBe("fail");
  });

  it("splitting one stroke into two pen lifts is still fine at level 3", () => {
    const s = resample(resh[0], 2);
    const mid = Math.floor(s.length / 2);
    const split: Stroke[] = [s.slice(0, mid + 1), s.slice(mid)];
    expect(checkTrace(resh, split, 3, P).result).toBe("ok");
  });
});

describe("resample", () => {
  it("keeps both ends and spaces points evenly", () => {
    const pts = resample([[0, 0], [10, 0]], 2);
    expect(pts[0]).toEqual([0, 0]);
    expect(pts[pts.length - 1]).toEqual([10, 0]);
    expect(pts.length).toBe(6);
  });
});

describe("starsFromScore", () => {
  it("maps score to stars", () => {
    const t = GAME.stars.byAccuracy;
    expect(starsFromScore(0.4, t)).toBe(0);
    expect(starsFromScore(0.5, t)).toBe(1);
    expect(starsFromScore(0.8, t)).toBe(2);
    expect(starsFromScore(0.95, t)).toBe(3);
  });
});
