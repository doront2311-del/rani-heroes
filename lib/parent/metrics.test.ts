import { describe, expect, it } from "vitest";
import { newProgress } from "@/lib/learning";
import {
  accuracyByDay, additionAccuracy, askedToPlay, backupDue, countKnown, gameStats, medianSessionMin,
  minutesByDay, minutesByWorld, pairSamples, playDaysThisWeek, trackAccuracy, weekOf,
} from "./metrics";

const T = "2026-12-20";
const ts = (day: string, h = 10) => new Date(`${day}T${String(h).padStart(2, "0")}:00:00`).getTime();
const ev = (type: string, day: string, props: Record<string, unknown> = {}) => ({ type, ts: ts(day), props }) as never;
const r = (day: string, game: string, first_try: boolean, world = "numbers") => ({ day, game, first_try, world });

describe("parent metrics (hand-checked)", () => {
  it("known counts", () => {
    const p = {
      a: { ...newProgress("letters:ו", "letter"), state: "known" as const },
      b: { ...newProgress("letters:ר", "letter"), state: "practicing" as const },
      c: { ...newProgress("numbers:1", "number"), state: "known" as const },
    };
    expect(countKnown(p, "letter")).toBe(1);
    expect(countKnown(p, "number")).toBe(1);
  });

  it("addition accuracy over 7 days: 3 of 4", () => {
    const rs = [r(T, "add", true), r(T, "add", true), r("2026-12-15", "add", false), r("2026-12-14", "add", true), r("2026-12-13", "add", false), r(T, "count", false)];
    expect(additionAccuracy(rs, T)).toBe(0.75);
    expect(additionAccuracy([], T)).toBeNull();
  });

  it("accuracy per day", () => {
    const rs = [r(T, "count", true), r(T, "count", false), r("2026-12-19", "count", true)];
    const a = accuracyByDay(rs, T, 3);
    expect(a).toEqual([{ day: "2026-12-18", acc: null }, { day: "2026-12-19", acc: 1 }, { day: T, acc: 0.5 }]);
  });

  it("minutes per day, play days, median session", () => {
    const es = [
      ev("session_started", T), ev("session_ended", T, { duration_s: 600 }),
      ev("session_started", T), ev("session_ended", T, { duration_s: 300 }),
      ev("session_started", "2026-12-18"), ev("session_ended", "2026-12-18", { duration_s: 1200 }),
      ev("session_started", "2026-12-01"),
    ];
    expect(minutesByDay(es, T, 3)).toEqual([{ day: "2026-12-18", min: 20 }, { day: "2026-12-19", min: 0 }, { day: T, min: 15 }]);
    expect(playDaysThisWeek(es, T)).toBe(2);
    expect(medianSessionMin(es, T)).toBe(10);
  });

  it("minutes per world and game stats with abandons", () => {
    const es = [
      ev("mission_started", T, { mission_id: "m1", world: "letters", game: "trace" }),
      ev("mission_finished", T, { mission_id: "m1", duration_s: 120 }),
      ev("mission_started", T, { mission_id: "m2", world: "letters", game: "trace" }),
      ev("mission_abandoned", T, { mission_id: "m2", items_done: 1 }),
      ev("mission_started", T, { mission_id: "m3", world: "numbers", game: "count" }),
      ev("mission_finished", T, { mission_id: "m3", duration_s: 60 }),
    ];
    expect(minutesByWorld(es, T)).toEqual({ letters: 2, numbers: 1 });
    expect(gameStats(es, T)).toEqual([
      { key: "letters:trace", started: 2, abandoned: 1, abandonRate: 0.5 },
      { key: "numbers:count", started: 1, abandoned: 0, abandonRate: 0 },
    ]);
  });

  it("asked to play, weeks, backup reminder", () => {
    expect(askedToPlay([ev("parent_asked_to_play", T), ev("parent_asked_to_play", "2026-12-01")], T)).toBe(1);
    expect(weekOf("2026-12-21")).toBe("2026-W52");
    expect(weekOf("2027-01-01")).toBe("2026-W53");
    expect(weekOf("2026-01-01")).toBe("2026-W01");
    expect(backupDue(undefined, 0, 14)).toBe(true);
    expect(backupDue(0, 13 * 86400000, 14)).toBe(false);
    expect(backupDue(0, 14 * 86400000, 14)).toBe(true);
  });

  it("track accuracy is the mean of the last 5", () => {
    const es = [0.2, 0.5, 0.6, 0.7, 0.8, 0.9].map((a, i) => ({ type: "track_completed", ts: i, props: { accuracy: a } }) as never);
    expect(trackAccuracy(es)).toBeCloseTo(0.7);
    expect(trackAccuracy([])).toBeNull();
  });

  it("gallery pairs week 1 with week 4, else the latest", () => {
    const w = (week: string) => ({ week });
    expect(pairSamples([w("2026-W52"), w("2026-W50"), w("2027-W01"), w("2027-W02")], 3)).toEqual([w("2026-W50"), w("2027-W01")]);
    expect(pairSamples([w("2026-W50"), w("2026-W51")], 3)).toEqual([w("2026-W50"), w("2026-W51")]);
    expect(pairSamples([w("2026-W50")], 3)).toEqual([w("2026-W50"), undefined]);
    // 2027 has 52 weeks: W52 → 2028-W01 is one week, not two.
    expect(pairSamples([w("2027-W51"), w("2028-W01"), w("2028-W02")], 3)).toEqual([w("2027-W51"), w("2028-W02")]);
    expect(pairSamples([w("2027-W51"), w("2028-W01"), w("2028-W03")], 2)).toEqual([w("2027-W51"), w("2028-W01")]);
  });
});
