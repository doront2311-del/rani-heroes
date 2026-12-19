import { describe, expect, it } from "vitest";
import {
  START_LEVEL, addDays, applyPractice, isReviewDue, itemId, newProgress, nextLevel, nextNew,
  pickCategory, pickToday, recommendWriting, unlocked, type ItemProgress, type Practice,
} from ".";

const D1 = "2026-12-01";
const D2 = "2026-12-02";
const recog = (date: string, firstTry = true): Practice => ({ date, skill: "recog", firstTry });
const write = (date: string, unaided = true, firstTry = true): Practice => ({ date, skill: "write", firstTry, unaided });

function run(p: ItemProgress, ...rs: Practice[]) {
  const changes = [];
  for (const r of rs) {
    const out = applyPractice(p, r);
    p = out.progress;
    if (out.change) changes.push(out.change);
  }
  return { p, changes };
}

describe("item states", () => {
  it("new → practicing on first answer, with a mastery change", () => {
    const { p, changes } = run(newProgress("letters:ו", "letter"), recog(D1, false));
    expect(p.state).toBe("practicing");
    expect(changes).toEqual([{ id: "letters:ו", from: "new", to: "practicing" }]);
  });

  it("letter needs recognition AND unaided writing on 2 different days", () => {
    const start = newProgress("letters:ו", "letter");
    expect(run(start, recog(D1), write(D1), recog(D1), write(D1)).p.state).toBe("practicing"); // one day only
    expect(run(start, recog(D1), recog(D2)).p.state).toBe("practicing"); // no writing
    expect(run(start, recog(D1), write(D1, false), recog(D2), write(D2, false)).p.state).toBe("practicing"); // aided writing
    expect(run(start, recog(D1), write(D1), recog(D2), write(D2)).p.state).toBe("known");
  });

  it("recognition must be first try", () => {
    expect(run(newProgress("numbers:3", "number"), recog(D1, false), write(D1), recog(D2, false), write(D2)).p.state).toBe("practicing");
  });

  it("number follows the letter rule", () => {
    expect(run(newProgress("numbers:3", "number"), recog(D1), write(D1), recog(D2), write(D2)).p.state).toBe("known");
  });

  it("English word: recognition on 2 days is enough", () => {
    const { p, changes } = run(newProgress("english:red", "en"), recog(D1), recog(D2));
    expect(p.state).toBe("known");
    expect(changes.map((c) => c.to)).toEqual(["practicing", "known"]);
  });
});

describe("spaced review", () => {
  const known = run(newProgress("english:red", "en"), recog(D1), recog(D2)).p;

  it("schedules 2 days after becoming known", () => {
    expect(known.nextReview).toBe(addDays(D2, 2));
    expect(isReviewDue(known, addDays(D2, 1))).toBe(false);
    expect(isReviewDue(known, addDays(D2, 2))).toBe(true);
  });

  it("correct reviews step 2 → 5 → 10 days, then stop", () => {
    let p = known;
    let day = p.nextReview!;
    p = applyPractice(p, recog(day)).progress;
    expect(p.nextReview).toBe(addDays(day, 5));
    day = p.nextReview!;
    p = applyPractice(p, recog(day)).progress;
    expect(p.nextReview).toBe(addDays(day, 10));
    day = p.nextReview!;
    p = applyPractice(p, recog(day)).progress;
    expect(p.nextReview).toBeUndefined();
    expect(p.state).toBe("known");
  });

  it("a mistake on review goes back to practicing", () => {
    const { progress, change } = applyPractice(known, recog(known.nextReview!, false));
    expect(progress.state).toBe("practicing");
    expect(progress.recogDays).toEqual([]);
    expect(change).toEqual({ id: "english:red", from: "known", to: "practicing" });
  });

  it("a mistake before the review is due does not drop it", () => {
    expect(applyPractice(known, recog(addDays(D2, 1), false)).progress.state).toBe("known");
  });
});

describe("difficulty", () => {
  it("up after 2 good missions in a row, capped at 3", () => {
    let g = nextLevel(START_LEVEL, 1);
    expect(g.level).toBe(1);
    g = nextLevel(g, 0.8);
    expect(g.level).toBe(2);
    g = nextLevel(nextLevel(g, 1), 1);
    expect(g.level).toBe(3);
    expect(nextLevel(nextLevel(g, 1), 1).level).toBe(3);
  });
  it("down after 2 hard missions in a row, floor 1", () => {
    let g = { level: 2, good: 0, hard: 0 };
    g = nextLevel(g, 0.2);
    expect(g.level).toBe(2);
    g = nextLevel(g, 0.4);
    expect(g.level).toBe(1);
    expect(nextLevel(nextLevel(g, 0), 0).level).toBe(1);
  });
  it("a middling mission breaks both streaks", () => {
    let g = nextLevel(START_LEVEL, 1);
    g = nextLevel(g, 0.6);
    expect(nextLevel(g, 1).level).toBe(1);
  });
});

describe("today's item", () => {
  const order = ["ו", "ר", "נ", "י"];
  const W = "letters";
  const P = (it: string, over: Partial<ItemProgress>): [string, ItemProgress] => [
    itemId(W, it),
    { ...newProgress(itemId(W, it), "letter"), ...over },
  ];

  it("starts with the first item", () => {
    expect(pickToday(order, W, {}, D1)).toBe("ו");
  });
  it("opens the next item once the one before is practicing", () => {
    const prog = Object.fromEntries([P("ו", { state: "practicing", attempts: 4, firstTry: 4 })]);
    expect(nextNew(order, W, prog)).toBe("ר");
    expect(pickToday(order, W, prog, D1)).toBe("ר");
    expect(unlocked(order, W, prog)).toEqual(["ו", "ר"]);
  });
  it("a weak practicing item comes before a new one", () => {
    const prog = Object.fromEntries([P("ו", { state: "practicing", attempts: 4, firstTry: 1 })]);
    expect(pickToday(order, W, prog, D1)).toBe("ו");
  });
  it("a due review comes first", () => {
    const prog = Object.fromEntries([
      P("ו", { state: "practicing", attempts: 4, firstTry: 1 }),
      P("ר", { state: "known", nextReview: D1, reviewStep: 0 }),
    ]);
    expect(pickToday(order, W, prog, D2)).toBe("ר");
  });
  it("when everything is open and fine, the weakest practicing item", () => {
    const prog = Object.fromEntries(order.map((it, i) => P(it, { state: "practicing", attempts: 10, firstTry: 10 - i })));
    expect(pickToday(order, W, prog, D1)).toBe("י");
  });
});

describe("writing recommendation", () => {
  it("recommends writing until something was written today", () => {
    expect(recommendWriting(undefined, D1)).toBe(true);
    expect(recommendWriting(D1, D1)).toBe(false);
  });
});

describe("English category of the day", () => {
  const cats = [
    { id: "animals", words: ["dog", "cat"] },
    { id: "food", words: ["apple", "milk"] },
  ];
  const W = "english";
  const P = (w: string, over: Partial<ItemProgress>): [string, ItemProgress] => [itemId(W, w), { ...newProgress(itemId(W, w), "en"), ...over }];

  it("starts with the first category", () => {
    expect(pickCategory(cats, W, {}, D1)).toBe("animals");
  });
  it("moves on when a category has no new words", () => {
    const prog = Object.fromEntries([P("dog", { state: "known" }), P("cat", { state: "practicing", attempts: 2, firstTry: 2 })]);
    expect(pickCategory(cats, W, prog, D1)).toBe("food");
  });
  it("a weak word brings its category back", () => {
    const prog = Object.fromEntries([P("dog", { state: "practicing", attempts: 4, firstTry: 1 }), P("cat", { state: "known" })]);
    expect(pickCategory(cats, W, prog, D1)).toBe("animals");
  });
  it("a due review comes first", () => {
    const prog = Object.fromEntries([P("dog", { state: "practicing", attempts: 4, firstTry: 1 }), P("milk", { state: "known", nextReview: D1 })]);
    expect(pickCategory(cats, W, prog, D2)).toBe("food");
  });
});
