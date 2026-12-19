import { describe, expect, it } from "vitest";
import { chase, geo, pointAt, project, timeInside, trackStars, widthFor } from "./track";

const line = geo([[0, 0], [100, 0]]);

describe("track geometry", () => {
  it("projects onto the track", () => {
    const p = project(line, [30, 5]);
    expect(p.dist).toBeCloseTo(5);
    expect(p.along).toBeCloseTo(30);
  });
  it("point along an L-shaped track", () => {
    const g = geo([[0, 0], [10, 0], [10, 10]]);
    expect(g.length).toBe(20);
    expect(pointAt(g, 15)).toEqual([10, 5]);
    expect(pointAt(g, 99)).toEqual([10, 10]);
  });
});

describe("accuracy", () => {
  it("counts the share of time inside", () => {
    const s = [0, 100, 200, 300, 400].map((t, i) => ({ t, inside: i < 3 }));
    expect(timeInside(s)).toBeCloseTo(0.75);
  });
  it("ignores pen-lifted gaps", () => {
    const s = [{ t: 0, inside: true }, { t: 100, inside: true }, { t: 5000, inside: false }, { t: 5100, inside: false }];
    expect(timeInside(s)).toBeCloseTo(0.5);
  });
  it("stars from thresholds", () => {
    expect(trackStars(0.5, [0.6, 0.75, 0.9])).toBe(1);
    expect(trackStars(0.8, [0.6, 0.75, 0.9])).toBe(2);
    expect(trackStars(0.95, [0.6, 0.75, 0.9])).toBe(3);
  });
});

describe("hero chase", () => {
  it("slows outside but never stops or goes back", () => {
    const fast = chase(0, 50, true, 100, 0.2, 0.3);
    const slow = chase(0, 50, false, 100, 0.2, 0.3);
    expect(fast).toBeCloseTo(20);
    expect(slow).toBeCloseTo(6);
    expect(slow).toBeGreaterThan(0);
    expect(chase(30, 10, true, 100, 0.2, 0.3)).toBe(30);
    expect(chase(0, 5, true, 100, 0.2, 0.3)).toBe(5);
  });
});

describe("width", () => {
  it("narrows from 18 to 8 over 15 tracks", () => {
    expect(widthFor(0, 15, 18, 8)).toBe(18);
    expect(widthFor(14, 15, 18, 8)).toBe(8);
  });
});
