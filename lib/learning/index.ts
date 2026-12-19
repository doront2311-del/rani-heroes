// Pure learning rules (SPEC S10, S18): item states, "known", spaced review, difficulty, today's item.
// No I/O. Dates are local calendar days "YYYY-MM-DD".
import { GAME } from "@/config/game";

export type ItemState = "new" | "practicing" | "known";
export type ItemKind = "letter" | "number" | "en";

export interface ItemProgress {
  /** "<world>:<item>", e.g. "letters:ו". */
  id: string;
  kind: ItemKind;
  state: ItemState;
  /** Distinct days with a first-try correct recognition. */
  recogDays: string[];
  /** Distinct days with an unaided level-3 writing success. */
  writeDays: string[];
  attempts: number;
  firstTry: number;
  lastSeen?: string;
  /** Spaced review (only while known). */
  reviewStep?: number;
  nextReview?: string;
}

export interface Practice {
  date: string;
  skill: "recog" | "write";
  firstTry: boolean;
  /** Writing only: level 3, blank board, no help. */
  unaided?: boolean;
}

export interface MasteryChange {
  id: string;
  from: ItemState;
  to: ItemState;
}

export interface LearningConfig {
  mastery: { daysRequired: number };
  review: { intervalsDays: readonly number[] };
  difficulty: { upAfter: number; downAfter: number; levels: number; goodAt: number; hardBelow: number };
  learning: { weakBelow: number };
}

export const itemId = (world: string, item: string) => `${world}:${item}`;

export function newProgress(id: string, kind: ItemKind): ItemProgress {
  return { id, kind, state: "new", recogDays: [], writeDays: [], attempts: 0, firstTry: 0 };
}

export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
}

/** Local calendar day for a timestamp. */
export function dayOf(ts: number): string {
  const d = new Date(ts);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const withDay = (days: string[], day: string) => (days.includes(day) ? days : [...days, day].slice(-10));

function meetsKnown(p: ItemProgress, need: number): boolean {
  if (p.kind === "en") return p.recogDays.length >= need;
  return p.recogDays.length >= need && p.writeDays.length >= need;
}

export function isReviewDue(p: ItemProgress, today: string): boolean {
  return p.state === "known" && !!p.nextReview && p.nextReview <= today;
}

/** Apply one answered item. Returns the new progress and a mastery change, if any. */
export function applyPractice(
  prev: ItemProgress,
  r: Practice,
  cfg: LearningConfig = GAME,
): { progress: ItemProgress; change?: MasteryChange } {
  let p: ItemProgress = {
    ...prev,
    attempts: prev.attempts + 1,
    firstTry: prev.firstTry + (r.firstTry ? 1 : 0),
    lastSeen: r.date,
  };
  if (p.state === "new") p.state = "practicing";

  if (prev.state === "known") {
    if (isReviewDue(prev, r.date)) {
      if (!r.firstTry) {
        // A mistake on review sends it back to practicing; "known" has to be earned again.
        p = { ...p, state: "practicing", recogDays: [], writeDays: [], reviewStep: undefined, nextReview: undefined };
      } else {
        const step = (prev.reviewStep ?? 0) + 1;
        const days = cfg.review.intervalsDays[step];
        p = { ...p, reviewStep: step, nextReview: days === undefined ? undefined : addDays(r.date, days) };
      }
    }
  } else {
    if (r.skill === "recog" && r.firstTry) p.recogDays = withDay(p.recogDays, r.date);
    if (r.skill === "write" && r.firstTry && r.unaided) p.writeDays = withDay(p.writeDays, r.date);
    if (meetsKnown(p, cfg.mastery.daysRequired)) {
      p = { ...p, state: "known", reviewStep: 0, nextReview: addDays(r.date, cfg.review.intervalsDays[0]) };
    }
  }
  const change = p.state !== prev.state ? { id: p.id, from: prev.state, to: p.state } : undefined;
  return { progress: p, change };
}

export function accuracyOf(p: ItemProgress): number {
  return p.attempts === 0 ? 1 : p.firstTry / p.attempts;
}

/**
 * Today's item in a world (S10): a due review first, else a weak practicing item,
 * else the next new item (opens when the one before it is at least practicing),
 * else the weakest practicing item, else the first item.
 */
export function pickToday(
  order: readonly string[],
  world: string,
  progress: Readonly<Record<string, ItemProgress>>,
  today: string,
  cfg: LearningConfig = GAME,
): string {
  const get = (it: string) => progress[itemId(world, it)];
  const due = order
    .filter((it) => get(it) && isReviewDue(get(it), today))
    .sort((a, b) => get(a).nextReview!.localeCompare(get(b).nextReview!));
  if (due.length) return due[0];

  const practicing = order.filter((it) => get(it)?.state === "practicing");
  const byWeakness = [...practicing].sort((a, b) => accuracyOf(get(a)) - accuracyOf(get(b)));
  const weak = byWeakness.find((it) => accuracyOf(get(it)) < cfg.learning.weakBelow);
  if (weak) return weak;

  const next = nextNew(order, world, progress);
  if (next) return next;
  return byWeakness[0] ?? order[0];
}

/** The first new item whose predecessor is at least practicing (the first item is always open). */
export function nextNew(order: readonly string[], world: string, progress: Readonly<Record<string, ItemProgress>>): string | undefined {
  for (let i = 0; i < order.length; i++) {
    const p = progress[itemId(world, order[i])];
    if (p && p.state !== "new") continue;
    if (i === 0) return order[0];
    const before = progress[itemId(world, order[i - 1])];
    return before && before.state !== "new" ? order[i] : undefined;
  }
  return undefined;
}

/** Items open to play: everything touched plus the next new one. */
export function unlocked(order: readonly string[], world: string, progress: Readonly<Record<string, ItemProgress>>): string[] {
  const next = nextNew(order, world, progress);
  return order.filter((it) => {
    const p = progress[itemId(world, it)];
    return (p && p.state !== "new") || it === next;
  });
}

export interface GameLevel {
  level: number;
  good: number;
  hard: number;
}

export const START_LEVEL: GameLevel = { level: 1, good: 0, hard: 0 };

/** Difficulty after a finished mission: up after N good in a row, down after N hard in a row. */
export function nextLevel(g: GameLevel, accuracy: number, cfg: LearningConfig = GAME): GameLevel {
  const d = cfg.difficulty;
  if (accuracy >= d.goodAt) {
    const good = g.good + 1;
    if (good >= d.upAfter && g.level < d.levels) return { level: g.level + 1, good: 0, hard: 0 };
    return { level: g.level, good, hard: 0 };
  }
  if (accuracy < d.hardBelow) {
    const hard = g.hard + 1;
    if (hard >= d.downAfter && g.level > 1) return { level: g.level - 1, good: 0, hard: 0 };
    return { level: g.level, good: 0, hard };
  }
  return { level: g.level, good: 0, hard: 0 };
}

/** "Recommended" badge on writing when nothing was written today. */
export function recommendWriting(lastWriteDay: string | undefined, today: string): boolean {
  return lastWriteDay !== today;
}

/**
 * English: a category is the mission, words are the tracked items (S5).
 * A category with a due review word first, then the one holding the weakest practicing word,
 * then the first category that still has new words, else the first.
 */
export function pickCategory(
  categories: readonly { id: string; words: readonly string[] }[],
  world: string,
  progress: Readonly<Record<string, ItemProgress>>,
  today: string,
  cfg: LearningConfig = GAME,
): string {
  const get = (w: string) => progress[itemId(world, w)];
  const due = categories.find((c) => c.words.some((w) => get(w) && isReviewDue(get(w), today)));
  if (due) return due.id;
  let weakest: { id: string; acc: number } | null = null;
  for (const c of categories)
    for (const w of c.words) {
      const p = get(w);
      if (p?.state !== "practicing") continue;
      const acc = accuracyOf(p);
      if (acc < cfg.learning.weakBelow && (!weakest || acc < weakest.acc)) weakest = { id: c.id, acc };
    }
  if (weakest) return weakest.id;
  const fresh = categories.find((c) => c.words.some((w) => !get(w) || get(w).state === "new"));
  return (fresh ?? categories[0]).id;
}

/**
 * Parent overrides on a learning order (S11): closed items are removed; items the parent
 * opened move to the front so they're playable now (the first item is always open).
 */
export function withOverrides(order: readonly string[], open: readonly string[], closed: readonly string[]): string[] {
  const shut = new Set(closed);
  const front = order.filter((it) => open.includes(it) && !shut.has(it));
  const rest = order.filter((it) => !front.includes(it) && !shut.has(it));
  const out = [...front, ...rest];
  return out.length ? out : [...order];
}
