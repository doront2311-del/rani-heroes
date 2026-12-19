// Pure metrics for the parent screen (SPEC S11, 2.2-2.3). Inputs are the saved records; no I/O.
import type { GameEvent } from "@/lib/events";
import { addDays, dayOf, type ItemProgress } from "@/lib/learning";

export interface ResultLike {
  day: string;
  world: string;
  game: string;
  first_try: boolean;
}

const lastDays = (today: string, n: number) => Array.from({ length: n }, (_, i) => addDays(today, i - n + 1));
const dayOfTs = dayOf;
const ratio = (a: number, b: number) => (b === 0 ? null : a / b);

export function countKnown(progress: Record<string, ItemProgress>, kind: ItemProgress["kind"]): number {
  return Object.values(progress).filter((p) => p.kind === kind && p.state === "known").length;
}

/** First-try accuracy on addition over the last n days (null = no data). */
export function additionAccuracy(results: ResultLike[], today: string, n = 7): number | null {
  const from = addDays(today, -(n - 1));
  const rs = results.filter((r) => r.game === "add" && r.day >= from && r.day <= today);
  return ratio(rs.filter((r) => r.first_try).length, rs.length);
}

/** First-try accuracy per day for the last n days. */
export function accuracyByDay(results: ResultLike[], today: string, n = 14): { day: string; acc: number | null }[] {
  return lastDays(today, n).map((day) => {
    const rs = results.filter((r) => r.day === day);
    return { day, acc: ratio(rs.filter((r) => r.first_try).length, rs.length) };
  });
}

type Ev = Pick<GameEvent, "type" | "ts" | "props">;

/** Minutes played per day (from session_ended), last n days. */
export function minutesByDay(events: Ev[], today: string, n = 14): { day: string; min: number }[] {
  const sum: Record<string, number> = {};
  for (const e of events) {
    if (e.type !== "session_ended") continue;
    const d = dayOfTs(e.ts);
    sum[d] = (sum[d] ?? 0) + (e.props as { duration_s: number }).duration_s / 60;
  }
  return lastDays(today, n).map((day) => ({ day, min: Math.round((sum[day] ?? 0) * 10) / 10 }));
}

/** Days with at least one session in the 7 days ending today. */
export function playDaysThisWeek(events: Ev[], today: string): number {
  const days = new Set(events.filter((e) => e.type === "session_started").map((e) => dayOfTs(e.ts)));
  return lastDays(today, 7).filter((d) => days.has(d)).length;
}

/** Median session length in minutes over the last 7 days (null = none). */
export function medianSessionMin(events: Ev[], today: string): number | null {
  const from = addDays(today, -6);
  const xs = events
    .filter((e) => e.type === "session_ended" && dayOfTs(e.ts) >= from && dayOfTs(e.ts) <= today)
    .map((e) => (e.props as { duration_s: number }).duration_s / 60)
    .sort((a, b) => a - b);
  if (!xs.length) return null;
  const m = Math.floor(xs.length / 2);
  return Math.round((xs.length % 2 ? xs[m] : (xs[m - 1] + xs[m]) / 2) * 10) / 10;
}

/** Minutes per world (finished missions, last 7 days). */
export function minutesByWorld(events: Ev[], today: string): Record<string, number> {
  const from = addDays(today, -6);
  const worldOf: Record<string, string> = {};
  for (const e of events) if (e.type === "mission_started") worldOf[(e.props as { mission_id: string }).mission_id] = (e.props as { world: string }).world;
  const out: Record<string, number> = {};
  for (const e of events) {
    if (e.type !== "mission_finished") continue;
    const d = dayOfTs(e.ts);
    if (d < from || d > today) continue;
    const p = e.props as { mission_id: string; duration_s: number };
    const w = worldOf[p.mission_id];
    if (!w) continue;
    out[w] = Math.round(((out[w] ?? 0) + p.duration_s / 60) * 10) / 10;
  }
  return out;
}

export interface GameStat {
  key: string;
  started: number;
  abandoned: number;
  abandonRate: number;
}

/** Missions started and abandoned per "<world>:<game>" (last 7 days), most played first. */
export function gameStats(events: Ev[], today: string): GameStat[] {
  const from = addDays(today, -6);
  const keyOf: Record<string, string> = {};
  const started: Record<string, number> = {};
  const abandoned: Record<string, number> = {};
  for (const e of events) {
    const d = dayOfTs(e.ts);
    if (d < from || d > today) continue;
    if (e.type === "mission_started") {
      const p = e.props as { mission_id: string; world: string; game: string };
      const k = `${p.world}:${p.game}`;
      keyOf[p.mission_id] = k;
      started[k] = (started[k] ?? 0) + 1;
    }
  }
  for (const e of events) {
    if (e.type !== "mission_abandoned") continue;
    const k = keyOf[(e.props as { mission_id: string }).mission_id];
    if (k) abandoned[k] = (abandoned[k] ?? 0) + 1;
  }
  return Object.keys(started)
    .map((key) => ({ key, started: started[key], abandoned: abandoned[key] ?? 0, abandonRate: (abandoned[key] ?? 0) / started[key] }))
    .sort((a, b) => b.started - a.started);
}

/** "Rani asked to play" taps in the last 7 days. */
export function askedToPlay(events: Ev[], today: string): number {
  const from = addDays(today, -6);
  return events.filter((e) => e.type === "parent_asked_to_play" && dayOfTs(e.ts) >= from && dayOfTs(e.ts) <= today).length;
}

/** ISO-like week key for the writing gallery: "YYYY-Www". */
export function weekOf(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  const dow = (t.getUTCDay() + 6) % 7;
  t.setUTCDate(t.getUTCDate() - dow + 3);
  const firstThu = new Date(Date.UTC(t.getUTCFullYear(), 0, 4));
  const week = 1 + Math.round(((t.getTime() - firstThu.getTime()) / 86400000 - 3 + ((firstThu.getUTCDay() + 6) % 7)) / 7);
  return `${t.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

/** Should the parent be reminded to back up? */
export function backupDue(lastBackupAt: number | undefined, now: number, afterDays: number): boolean {
  return lastBackupAt === undefined || now - lastBackupAt >= afterDays * 86400000;
}

/** Average time-inside share of the last n tracks (null = none). */
export function trackAccuracy(events: Ev[], n = 5): number | null {
  const xs = events
    .filter((e) => e.type === "track_completed")
    .sort((a, b) => a.ts - b.ts)
    .slice(-n)
    .map((e) => (e.props as { accuracy: number }).accuracy);
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
}

/** First-try accuracy per day for one world. */
export function accuracyByDayFor(results: ResultLike[], world: string, today: string, n = 14) {
  return accuracyByDay(results.filter((r) => r.world === world), today, n);
}

/** Week index from the Monday of an ISO week, so the gap between weeks is real across years. */
const weekNum = (w: string) => {
  const [y, n] = w.split("-W").map(Number);
  const jan4 = Date.UTC(y, 0, 4);
  const monday1 = jan4 - ((new Date(jan4).getUTCDay() + 6) % 7) * 86400000;
  return Math.round((monday1 + (n - 1) * 7 * 86400000) / (7 * 86400000));
};

/** Gallery pair (S20): the earliest sample and the first one at least `apart` weeks later (else the latest). */
export function pairSamples<S extends { week: string }>(list: readonly S[], apart: number): [S, S | undefined] {
  const sorted = [...list].sort((a, b) => weekNum(a.week) - weekNum(b.week));
  const first = sorted[0];
  const later = sorted.slice(1);
  const pick = later.find((s) => weekNum(s.week) >= weekNum(first.week) + apart) ?? later[later.length - 1];
  return [first, pick];
}
