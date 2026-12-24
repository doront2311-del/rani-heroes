// The level quiz: 8 short stages, each checking one letter in a different way. Pure: no I/O.
import { CONFIG } from "../config.ts";
import { missionReward } from "../economy/index.ts";
import { LETTER_RULES, heroLevel, rec, type GameState, type MissionApplied, type MissionResult } from "./state.ts";
import { recordRecognition, recordWriting } from "../learning/index.ts";

export const QUIZ_STAGES = ["name", "sound", "picToLetter", "letterToPic", "bubbles", "findAll", "connect", "write"] as const;
export type QuizStage = (typeof QUIZ_STAGES)[number];

/** A stage passes when he made at most this many wrong taps or wrong lines. */
export const stageMistakesAllowed = (stage: QuizStage): number =>
  (CONFIG.quiz.mistakesByStage as Partial<Record<QuizStage, number>>)[stage] ?? CONFIG.quiz.stageMistakes;
export const stagePassed = (s: QuizStage, mistakes: number) => mistakes <= stageMistakesAllowed(s);

/** Letters he may take a quiz on: practiced at least once and not closed by the parent. */
export function quizLetters(s: GameState): string[] {
  return CONFIG.letters.order.filter((ch) => rec(s, ch).state !== "new" && !s.settings.closedLetters.includes(ch));
}

export type QuizOutcome = { correct: number; passed: boolean; recognitionOk: boolean; writingOk: boolean };

/** `results[i]` is whether stage i passed; the last stage is writing. */
export function quizOutcome(results: readonly boolean[]): QuizOutcome {
  const correct = results.filter(Boolean).length;
  const recog = results.slice(0, -1);
  return {
    correct,
    passed: correct >= CONFIG.quiz.passAt,
    recognitionOk: recog.filter(Boolean).length >= recog.length - 1,
    writingOk: results[results.length - 1] === true,
  };
}

/**
 * Apply a finished quiz: it counts as one recognition and one unaided writing for today (one of the
 * days needed for "knows"); passing pays like a golden mission and adds the quiz sticker.
 */
export function applyQuiz(s: GameState, item: string, results: readonly boolean[], today: string): MissionApplied & { quiz: QuizOutcome } {
  const quiz = quizOutcome(results);
  const accuracy = quiz.correct / results.length;
  const reward = missionReward(accuracy, quiz.passed, CONFIG.stars, CONFIG.economy.coinsByStars, CONFIG.golden.coinMultiplier);
  const from = rec(s, item);
  let r = from;
  r = recordRecognition(r, quiz.recognitionOk, LETTER_RULES, today);
  r = recordWriting(r, quiz.writingOk, quiz.writingOk, LETTER_RULES, today);
  const hero = s.activeHero;
  const levelBefore = heroLevel(s, hero);
  const state: GameState = {
    ...s,
    coins: s.coins + reward.coins,
    heroes: { ...s.heroes, [hero]: { stars: (s.heroes[hero]?.stars ?? 0) + reward.heroStars } },
    letters: { ...s.letters, [item]: r },
    quizPassed: quiz.passed && !s.quizPassed.includes(item) ? [...s.quizPassed, item] : s.quizPassed,
  };
  const masteryChanges = r.state !== from.state ? [{ item, from: from.state, to: r.state }] : [];
  return { state, reward, levelBefore, levelAfter: heroLevel(state, hero), masteryChanges, quiz };
}

export function quizMission(item: string, results: readonly boolean[]): MissionResult {
  const q = quizOutcome(results);
  return { world: "letters", game: "quiz", item, accuracy: q.correct / results.length, golden: false, outcomes: [] };
}
