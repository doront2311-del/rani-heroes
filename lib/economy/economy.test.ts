import { describe, expect, it } from "vitest";
import { coinsFor } from ".";

describe("coinsFor", () => {
  it("maps stars to coins", () => {
    expect([1, 2, 3].map((s) => coinsFor(s, false))).toEqual([1, 2, 3]);
  });
  it("golden doubles", () => {
    expect(coinsFor(3, true)).toBe(6);
  });
  it("clamps odd input", () => {
    expect(coinsFor(0, false)).toBe(1);
    expect(coinsFor(9, false)).toBe(3);
  });
});
