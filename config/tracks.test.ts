import { describe, expect, it } from "vitest";
import { TRACKS } from "./tracks";

describe("tracks", () => {
  it("15 tracks, widths 18 → 8, inside the box", () => {
    expect(TRACKS).toHaveLength(15);
    expect(TRACKS[0].width).toBe(18);
    expect(TRACKS[14].width).toBe(8);
    for (const t of TRACKS) {
      expect(t.points.length).toBeGreaterThanOrEqual(2);
      for (const [x, y] of [...t.points, ...t.branches.flat()]) {
        expect(x >= 0 && x <= 160 && y >= 0 && y <= 100).toBe(true);
      }
    }
  });
  it("mazes have dead ends", () => {
    expect(TRACKS.filter((t) => t.kind === "maze").every((t) => t.branches.length > 0)).toBe(true);
  });
});
