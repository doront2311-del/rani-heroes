import { describe, expect, it } from "vitest";
import { countSince, firstTryAccuracy, gameStats, minutesByDay, sessionDaysInWeek } from "@/lib/kpi";
import type { GameEvent } from "@/lib/game/state";

const dayOf = (iso: string) => iso.slice(0, 10);
const ev = (name: string, at: string, props: GameEvent["props"] = {}): GameEvent => ({ id: Math.random().toString(), name, at, props });

describe("kpi", () => {
  const events = [
    ev("session_started", "2026-12-20T10:00:00Z"),
    ev("session_ended", "2026-12-20T10:15:00Z", { duration_s: 900 }),
    ev("session_started", "2026-12-21T10:00:00Z"),
    ev("session_ended", "2026-12-21T10:20:00Z", { duration_s: 1200 }),
    ev("mission_started", "2026-12-21T10:01:00Z", { mission_id: "a", game: "write" }),
    ev("mission_finished", "2026-12-21T10:03:00Z", { mission_id: "a" }),
    ev("mission_started", "2026-12-21T10:04:00Z", { mission_id: "b", game: "catch" }),
    ev("mission_abandoned", "2026-12-21T10:05:00Z", { mission_id: "b" }),
    ev("item_answered", "2026-12-21T10:02:00Z", { attempt: 1, correct: true }),
    ev("item_answered", "2026-12-21T10:02:10Z", { attempt: 1, correct: false }),
    ev("item_answered", "2026-12-21T10:02:20Z", { attempt: 2, correct: true }),
    ev("parent_asked_to_play", "2026-12-21T09:00:00Z"),
  ];
  it("minutes per day", () => {
    const m = minutesByDay(events, "2026-12-21", dayOf, 3);
    expect(m).toEqual([{ day: "2026-12-19", minutes: 0 }, { day: "2026-12-20", minutes: 15 }, { day: "2026-12-21", minutes: 20 }]);
  });
  it("missions per game, finished and abandoned", () => {
    expect(gameStats(events)).toEqual({ write: { started: 1, finished: 1, abandoned: 0 }, catch: { started: 1, finished: 0, abandoned: 1 } });
  });
  it("first-try accuracy counts only first answers", () => {
    expect(firstTryAccuracy(events, "2026-12-21", dayOf)).toBe(0.5);
  });
  it("asked to play and play days in the week", () => {
    expect(countSince(events, "parent_asked_to_play", "2026-12-21", dayOf)).toBe(1);
    expect(sessionDaysInWeek(events, "2026-12-21", dayOf)).toBe(2);
  });
});
