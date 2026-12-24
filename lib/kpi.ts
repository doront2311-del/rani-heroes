// Parent-screen numbers, computed from the local event log (SPEC S11, docs/ANALYTICS.md). Pure.
import type { GameEvent } from "./game/state.ts";
import { addDays } from "./learning/index.ts";

export type DayKey = (iso: string) => string;

export function minutesByDay(events: GameEvent[], today: string, dayOf: DayKey, days = 14) {
  const out: { day: string; minutes: number }[] = [];
  for (let i = days - 1; i >= 0; i--) out.push({ day: addDays(today, -i), minutes: 0 });
  for (const e of events) {
    if (e.name !== "session_ended") continue;
    const row = out.find((r) => r.day === dayOf(e.at));
    if (row) row.minutes += Number(e.props.duration_s ?? 0) / 60;
  }
  return out.map((r) => ({ ...r, minutes: Math.round(r.minutes) }));
}

export function gameStats(events: GameEvent[]) {
  const game = new Map<string, string>();
  const stats: Record<string, { started: number; finished: number; abandoned: number }> = {};
  for (const e of events) {
    const id = String(e.props.mission_id ?? "");
    if (e.name === "mission_started") {
      const g = String(e.props.game);
      game.set(id, g);
      (stats[g] ??= { started: 0, finished: 0, abandoned: 0 }).started++;
    } else if (e.name === "mission_finished" || e.name === "mission_abandoned") {
      const g = game.get(id);
      if (!g) continue;
      stats[g][e.name === "mission_finished" ? "finished" : "abandoned"]++;
    }
  }
  return stats;
}

/** Share of first answers that were correct, over the last `days` days. */
export function firstTryAccuracy(events: GameEvent[], today: string, dayOf: DayKey, days = 7): number | null {
  const from = addDays(today, -(days - 1));
  let n = 0;
  let ok = 0;
  for (const e of events) {
    if (e.name !== "item_answered" || e.props.attempt !== 1 || dayOf(e.at) < from) continue;
    n++;
    if (e.props.correct) ok++;
  }
  return n ? ok / n : null;
}

export function countSince(events: GameEvent[], name: string, today: string, dayOf: DayKey, days = 7) {
  const from = addDays(today, -(days - 1));
  return events.filter((e) => e.name === name && dayOf(e.at) >= from).length;
}

export function sessionDaysInWeek(events: GameEvent[], today: string, dayOf: DayKey) {
  const from = addDays(today, -6);
  return new Set(events.filter((e) => e.name === "session_started" && dayOf(e.at) >= from).map((e) => dayOf(e.at))).size;
}
