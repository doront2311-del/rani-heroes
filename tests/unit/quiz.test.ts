import { describe, expect, it } from "vitest";
import { applyQuiz, QUIZ_STAGES, quizLetters, quizOutcome, stagePassed } from "@/lib/game/quiz";
import { applyMission, initialState } from "@/lib/game/state";
import { newRecord } from "@/lib/learning";

const D1 = "2026-12-20", D2 = "2026-12-21";
const all = (n: number) => Array.from({ length: 8 }, (_, i) => i < n);
const practicing = () => ({ ...initialState(), letters: { ו: { ...newRecord(), state: "practicing" as const, attempts: 3 } } });

describe("level quiz", () => {
  it("has 8 stages, writing last", () => {
    expect(QUIZ_STAGES).toHaveLength(8);
    expect(QUIZ_STAGES[7]).toBe("write");
  });

  it("a stage passes with at most one wrong tap or line", () => {
    expect(stagePassed("name", 0)).toBe(true);
    expect(stagePassed("name", 1)).toBe(true);
    expect(stagePassed("name", 2)).toBe(false);
    expect(stagePassed("connect", 1)).toBe(true);
    expect(stagePassed("connect", 2)).toBe(false);
  });

  it("stage 7 is drawing lines, not memory", () => {
    expect(QUIZ_STAGES[6]).toBe("connect");
    expect(QUIZ_STAGES).not.toContain("memory");
  });

  it("passes at 7 of 8 stages, not at 6", () => {
    expect(quizOutcome(all(8)).passed).toBe(true);
    expect(quizOutcome([false, true, true, true, true, true, true, true]).passed).toBe(true);
    expect(quizOutcome([false, false, true, true, true, true, true, true]).passed).toBe(false);
  });

  it("writing counts only when the writing stage passed", () => {
    expect(quizOutcome([true, true, true, true, true, true, true, false]).writingOk).toBe(false);
    expect(quizOutcome(all(8)).writingOk).toBe(true);
  });

  it("only practiced letters that are not closed can be picked", () => {
    const s = practicing();
    expect(quizLetters(s)).toEqual(["ו"]);
    expect(quizLetters({ ...s, settings: { ...s.settings, closedLetters: ["ו"] } })).toEqual([]);
    expect(quizLetters(initialState())).toEqual([]);
  });

  it("passing marks the letter once, pays like golden, and counts one day toward knows", () => {
    const a = applyQuiz(practicing(), "ו", all(8), D1);
    expect(a.quiz.passed).toBe(true);
    expect(a.state.quizPassed).toEqual(["ו"]);
    expect(a.reward.coins).toBe(6); // 3 coins × 2
    expect(a.state.letters["ו"].recogDays).toEqual([D1]);
    expect(a.state.letters["ו"].writeDays).toEqual([D1]);
    expect(a.state.letters["ו"].state).toBe("practicing");
    const b = applyQuiz(a.state, "ו", all(8), D2);
    expect(b.state.quizPassed).toEqual(["ו"]);
    expect(b.state.letters["ו"].state).toBe("known"); // two different days
    expect(b.masteryChanges).toEqual([{ item: "ו", from: "practicing", to: "known" }]);
  });

  it("failing gives no ✓ and no golden pay", () => {
    const a = applyQuiz(practicing(), "ו", all(5), D1);
    expect(a.quiz.passed).toBe(false);
    expect(a.state.quizPassed).toEqual([]);
    expect(a.reward.coins).toBeLessThanOrEqual(2);
    expect(a.state.letters["ו"].writeDays).toEqual([]);
  });

  it("stars go to the active hero", () => {
    const s = practicing();
    const a = applyQuiz(s, "ו", all(8), D1);
    expect(a.state.heroes[s.activeHero]!.stars).toBe(a.reward.heroStars);
  });

  it("a quiz mission does not change any game's difficulty", () => {
    const s = practicing();
    const a = applyMission(s, { world: "letters", game: "quiz", item: "ו", accuracy: 1, golden: false, outcomes: [] }, D1);
    expect(a.state.difficulty).toEqual(s.difficulty);
  });
});
