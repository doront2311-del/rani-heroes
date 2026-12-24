// Mastery, spaced review, difficulty and item choice (SPEC S10, S18). Pure: no I/O.
// Days are local calendar days "YYYY-MM-DD" (Asia/Jerusalem), passed in by the caller.

export type MasteryState = "new" | "practicing" | "known";

export type ItemRecord = {
  state: MasteryState;
  recogDays: string[]; // distinct days with a first-try correct recognition
  writeDays: string[]; // distinct days with a level-3 unaided writing success
  attempts: number;
  firstTryCorrect: number;
  lastSeen: string | null;
  reviewStage: number; // how many reviews passed since becoming known
  nextReview: string | null;
};

export type LearningRules = {
  daysRequired: number;
  needsWriting: boolean; // letters and numbers: yes; English words: no
  reviewIntervalsDays: readonly number[];
};

export const newRecord = (): ItemRecord => ({
  state: "new", recogDays: [], writeDays: [], attempts: 0, firstTryCorrect: 0, lastSeen: null, reviewStage: 0, nextReview: null,
});

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

const addDay = (days: string[], day: string) => (days.includes(day) ? days : [...days, day]);

export const isReviewDue = (r: ItemRecord, today: string) => r.state === "known" && r.nextReview !== null && r.nextReview <= today;

function settle(r: ItemRecord, rules: LearningRules, today: string): ItemRecord {
  if (r.state === "known") return r;
  const recogOk = r.recogDays.length >= rules.daysRequired;
  const writeOk = !rules.needsWriting || r.writeDays.length >= rules.daysRequired;
  if (recogOk && writeOk) {
    return { ...r, state: "known", reviewStage: 0, nextReview: addDays(today, rules.reviewIntervalsDays[0] ?? 2) };
  }
  return r.state === "new" ? { ...r, state: "practicing" } : r;
}

/** A known item reviewed today: success moves it to the next interval, a mistake sends it back to practicing. */
function review(r: ItemRecord, ok: boolean, rules: LearningRules, today: string): ItemRecord {
  if (!ok) return { ...r, state: "practicing", recogDays: [], writeDays: [], reviewStage: 0, nextReview: null };
  const stage = r.reviewStage + 1;
  const interval = rules.reviewIntervalsDays[stage];
  return { ...r, reviewStage: stage, nextReview: interval === undefined ? null : addDays(today, interval) };
}

export function recordRecognition(r: ItemRecord, firstTryCorrect: boolean, rules: LearningRules, today: string): ItemRecord {
  const due = isReviewDue(r, today);
  let next: ItemRecord = {
    ...r,
    attempts: r.attempts + 1,
    firstTryCorrect: r.firstTryCorrect + (firstTryCorrect ? 1 : 0),
    lastSeen: today,
    recogDays: firstTryCorrect ? addDay(r.recogDays, today) : r.recogDays,
  };
  if (due) return review(next, firstTryCorrect, rules, today);
  next = settle(next, rules, today);
  return next;
}

/** `unaidedLevel3` is true only for a level-3 success on a blank stage (SPEC S2/S10). */
export function recordWriting(r: ItemRecord, ok: boolean, unaidedLevel3: boolean, rules: LearningRules, today: string): ItemRecord {
  const due = isReviewDue(r, today);
  let next: ItemRecord = {
    ...r,
    attempts: r.attempts + 1,
    firstTryCorrect: r.firstTryCorrect + (ok ? 1 : 0),
    lastSeen: today,
    writeDays: ok && unaidedLevel3 ? addDay(r.writeDays, today) : r.writeDays,
  };
  if (due && unaidedLevel3) return review(next, ok, rules, today);
  next = settle(next, rules, today);
  return next;
}

/** 0..1; higher is stronger. */
export function strength(r: ItemRecord): number {
  if (r.state === "known") return 1;
  if (r.attempts === 0) return 0;
  return r.firstTryCorrect / r.attempts;
}

/** Items open to play: in order, until the first new one; a new one opens only if few are still practicing. */
export function openItems(order: readonly string[], recs: Record<string, ItemRecord | undefined>, maxPracticing: number, closed: readonly string[] = []): string[] {
  const out: string[] = [];
  let practicing = 0;
  for (const id of order) {
    if (closed.includes(id)) continue;
    const r = recs[id] ?? newRecord();
    if (r.state === "new") {
      if (out.length === 0 || practicing < maxPracticing) out.push(id);
      break;
    }
    if (r.state === "practicing") practicing++;
    out.push(id);
  }
  return out;
}

/**
 * The item to play next in a world: a due review, else the newest open item if it is new,
 * else the weakest practicing item (least recently seen first on ties), else the least recently seen.
 * `avoid` is the item just played, skipped when another choice exists.
 */
export function pickItem(order: readonly string[], recs: Record<string, ItemRecord | undefined>, today: string, maxPracticing: number, avoid?: string, closed: readonly string[] = []): string {
  const open = openItems(order, recs, maxPracticing, closed);
  if (open.length === 0) return order[0];
  const rec = (id: string) => recs[id] ?? newRecord();
  const pool = open.length > 1 && avoid ? open.filter((id) => id !== avoid) : open;
  const due = pool.filter((id) => isReviewDue(rec(id), today));
  if (due.length) return due[0];
  const last = open[open.length - 1];
  if (rec(last).state === "new" && last !== avoid) return last;
  const seen = (id: string) => rec(id).lastSeen ?? "";
  const practicing = pool.filter((id) => rec(id).state !== "known");
  const list = practicing.length ? practicing : pool;
  return [...list].sort((a, b) => strength(rec(a)) - strength(rec(b)) || seen(a).localeCompare(seen(b)))[0];
}

/** The golden mission's item: the weakest open item in the world. */
export function weakestOpen(order: readonly string[], recs: Record<string, ItemRecord | undefined>, maxPracticing: number, closed: readonly string[] = []): string {
  const open = openItems(order, recs, maxPracticing, closed);
  const rec = (id: string) => recs[id] ?? newRecord();
  return [...open].sort((a, b) => strength(rec(a)) - strength(rec(b)))[0] ?? order[0];
}

export type Difficulty = { level: 1 | 2 | 3; good: number; hard: number };
export const newDifficulty = (): Difficulty => ({ level: 1, good: 0, hard: 0 });

/** Up a level after `upAfter` successful missions in a row, down after `downAfter` hard ones. */
export function nextDifficulty(d: Difficulty, accuracy: number, o: { upAfter: number; downAfter: number; successAccuracy: number; hardAccuracy: number }): Difficulty {
  if (accuracy >= o.successAccuracy) {
    const good = d.good + 1;
    if (good >= o.upAfter && d.level < 3) return { level: (d.level + 1) as 1 | 2 | 3, good: 0, hard: 0 };
    return { ...d, good, hard: 0 };
  }
  if (accuracy < o.hardAccuracy) {
    const hard = d.hard + 1;
    if (hard >= o.downAfter && d.level > 1) return { level: (d.level - 1) as 1 | 2 | 3, good: 0, hard: 0 };
    return { ...d, hard, good: 0 };
  }
  return { ...d, good: 0, hard: 0 };
}
