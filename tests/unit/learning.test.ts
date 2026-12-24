import { describe, expect, it } from "vitest";
import {
  addDays, isReviewDue, newDifficulty, newRecord, nextDifficulty, openItems, pickItem, recordRecognition, recordWriting, weakestOpen,
  type ItemRecord,
} from "@/lib/learning";

const rules = { daysRequired: 2, needsWriting: true, reviewIntervalsDays: [2, 5, 10] };
const D1 = "2026-12-20", D2 = "2026-12-21";

function known(day = D2): ItemRecord {
  let r = newRecord();
  r = recordRecognition(r, true, rules, D1);
  r = recordWriting(r, true, true, rules, D1);
  r = recordRecognition(r, true, rules, day);
  return recordWriting(r, true, true, rules, day);
}

describe("mastery", () => {
  it("new → practicing on the first attempt", () => {
    expect(recordRecognition(newRecord(), false, rules, D1).state).toBe("practicing");
  });
  it("two recognitions and two writings on the same day are not enough", () => {
    let r = newRecord();
    for (let i = 0; i < 3; i++) { r = recordRecognition(r, true, rules, D1); r = recordWriting(r, true, true, rules, D1); }
    expect(r.state).toBe("practicing");
  });
  it("known after recognition and unaided writing on 2 different days", () => {
    expect(known().state).toBe("known");
    expect(known().nextReview).toBe(addDays(D2, 2));
  });
  it("aided writing (not level 3 blank) does not count", () => {
    let r = newRecord();
    for (const d of [D1, D2]) { r = recordRecognition(r, true, rules, d); r = recordWriting(r, true, false, rules, d); }
    expect(r.state).toBe("practicing");
  });
  it("words need only recognition on 2 days", () => {
    const w = { ...rules, needsWriting: false };
    let r = recordRecognition(newRecord(), true, w, D1);
    r = recordRecognition(r, true, w, D2);
    expect(r.state).toBe("known");
  });
  it("a wrong first try is not a recognition day", () => {
    let r = recordRecognition(newRecord(), false, rules, D1);
    expect(r.recogDays).toEqual([]);
    r = recordRecognition(r, true, rules, D1);
    expect(r.recogDays).toEqual([D1]);
  });
});

describe("spaced review", () => {
  it("is due after 2, then 5, then 10 days, then never", () => {
    let r = known();
    expect(isReviewDue(r, addDays(D2, 1))).toBe(false);
    let day = addDays(D2, 2);
    expect(isReviewDue(r, day)).toBe(true);
    r = recordRecognition(r, true, rules, day);
    expect(r.nextReview).toBe(addDays(day, 5));
    day = addDays(day, 5);
    r = recordRecognition(r, true, rules, day);
    expect(r.nextReview).toBe(addDays(day, 10));
    day = addDays(day, 10);
    r = recordRecognition(r, true, rules, day);
    expect(r.nextReview).toBeNull();
    expect(r.state).toBe("known");
  });
  it("a mistake on review sends it back to practicing", () => {
    const r = recordRecognition(known(), false, rules, addDays(D2, 2));
    expect(r.state).toBe("practicing");
    expect(r.recogDays).toEqual([]);
  });
});

describe("item choice", () => {
  const order = ["ו", "ר", "נ", "י"];
  it("starts with the first item", () => {
    expect(pickItem(order, {}, D1, 3)).toBe("ו");
  });
  it("opens the next item once the previous one is practicing", () => {
    const recs = { "ו": recordRecognition(newRecord(), true, rules, D1) };
    expect(openItems(order, recs, 3)).toEqual(["ו", "ר"]);
    expect(pickItem(order, recs, D1, 3, "ו")).toBe("ר");
  });
  it("opens no new item while too many are practicing", () => {
    const p = recordRecognition(newRecord(), true, rules, D1);
    const recs = { "ו": p, "ר": p, "נ": p };
    expect(openItems(order, recs, 3)).toEqual(["ו", "ר", "נ"]);
  });
  it("picks a due review before anything else", () => {
    const p = recordRecognition(newRecord(), false, rules, D1);
    const recs = { "ו": known(), "ר": p };
    expect(pickItem(order, recs, addDays(D2, 2), 3)).toBe("ו");
  });
  it("picks the weakest practicing item, not the one just played", () => {
    const weak = recordRecognition(newRecord(), false, rules, D1);
    const strong = recordRecognition(newRecord(), true, rules, D1);
    const recs = { "ו": strong, "ר": weak, "נ": strong };
    expect(pickItem(order, recs, D1, 3)).toBe("ר");
    expect(pickItem(order, recs, D1, 3, "ר")).not.toBe("ר");
  });
  it("skips closed items", () => {
    expect(pickItem(order, {}, D1, 3, undefined, ["ו"])).toBe("ר");
  });
  it("golden = weakest open", () => {
    const weak = recordRecognition(newRecord(), false, rules, D1);
    const strong = recordRecognition(newRecord(), true, rules, D1);
    expect(weakestOpen(order, { "ו": strong, "ר": weak, "נ": strong }, 3)).toBe("ר");
  });
});

describe("difficulty", () => {
  const o = { upAfter: 2, downAfter: 2, successAccuracy: 0.9, hardAccuracy: 0.5 };
  it("goes up after 2 successful missions in a row", () => {
    let d = nextDifficulty(newDifficulty(), 1, o);
    expect(d.level).toBe(1);
    d = nextDifficulty(d, 0.95, o);
    expect(d.level).toBe(2);
  });
  it("a middling mission breaks the streak", () => {
    let d = nextDifficulty(newDifficulty(), 1, o);
    d = nextDifficulty(d, 0.7, o);
    d = nextDifficulty(d, 1, o);
    expect(d.level).toBe(1);
  });
  it("goes down after 2 hard missions, never below 1 or above 3", () => {
    let d = { level: 2 as const, good: 0, hard: 0 };
    d = nextDifficulty(nextDifficulty(d, 0.2, o), 0.2, o) as typeof d;
    expect(d.level).toBe(1);
    let e = nextDifficulty(nextDifficulty(d, 0.1, o), 0.1, o);
    expect(e.level).toBe(1);
    e = { level: 3, good: 0, hard: 0 };
    e = nextDifficulty(nextDifficulty(e, 1, o), 1, o);
    expect(e.level).toBe(3);
  });
});
