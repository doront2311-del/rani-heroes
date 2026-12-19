import { describe, expect, it } from "vitest";
import { seeded } from "@/lib/mission";
import { checkAnswer, createGate, GateClosedError, makeExercise } from "./gate";

describe("parent gate", () => {
  it("exercise factors stay in range", () => {
    const r = seeded(4);
    for (let i = 0; i < 200; i++) {
      const e = makeExercise(r, [3, 9]);
      expect(e.a).toBeGreaterThanOrEqual(3);
      expect(e.b).toBeLessThanOrEqual(9);
      expect(e.answer).toBe(e.a * e.b);
    }
  });

  it("only the exact product passes", () => {
    const e = { a: 7, b: 3, answer: 21 };
    expect(checkAnswer(e, "21")).toBe(true);
    expect(checkAnswer(e, " 21 ")).toBe(true);
    expect(checkAnswer(e, "12")).toBe(false);
    expect(checkAnswer(e, "")).toBe(false);
    expect(checkAnswer(e, "21.0")).toBe(false);
  });

  it("actions need an open gate; it times out and closes", () => {
    const g = createGate(1000);
    expect(() => g.require(0)).toThrow(GateClosedError);
    g.open(0);
    expect(g.isOpen(500)).toBe(true);
    g.require(900); // extends to 1900
    expect(g.isOpen(1800)).toBe(true);
    expect(() => g.require(2000)).toThrow(GateClosedError);
    g.open(3000);
    g.close();
    expect(g.isOpen(3001)).toBe(false);
  });
});
