"use client";
// Parent progress view (SPEC S11, 2.2-2.3). All numbers come from lib/parent/metrics over the tablet's data.
import { useEffect, useState } from "react";
import { EN_WORDS } from "@/config/english";
import { GAME } from "@/config/game";
import { LETTER_ORDER } from "@/config/letters";
import { NUMBER_ORDER } from "@/config/numbers";
import type { GameEvent } from "@/lib/events";
import { dayOf, itemId, type ItemProgress } from "@/lib/learning";
import {
  accuracyByDayFor, additionAccuracy, askedToPlay, countKnown, gameStats, medianSessionMin, minutesByDay,
  minutesByWorld, playDaysThisWeek, trackAccuracy,
} from "@/lib/parent/metrics";
import { getAll, type ResultRecord } from "@/lib/store/db";
import { now } from "@/lib/time";
import { useGameData } from "../data";
import { GAME_NAMES, pct, Section, WORLD_NAMES } from "./shared";

const STATE_COLOR: Record<string, string> = { new: "bg-slate-600", practicing: "bg-amber-500", known: "bg-emerald-600" };

function Map({ items, world, progress, testId }: { items: string[]; world: string; progress: Record<string, ItemProgress>; testId: string }) {
  return (
    <div className="flex flex-wrap gap-1" data-testid={testId}>
      {items.map((it) => {
        const st = progress[itemId(world, it)]?.state ?? "new";
        return (
          <span key={it} data-state={st} className={`flex h-10 min-w-10 items-center justify-center rounded-lg px-1 text-lg ${STATE_COLOR[st]}`}>
            {it}
          </span>
        );
      })}
    </div>
  );
}

export default function Progress({ refreshKey }: { refreshKey: number }) {
  const { progress } = useGameData();
  const [events, setEvents] = useState<GameEvent[] | null>(null);
  const [results, setResults] = useState<ResultRecord[]>([]);
  useEffect(() => {
    let alive = true;
    Promise.all([getAll<GameEvent>("events"), getAll<ResultRecord>("results")])
      .then(([e, r]) => {
        if (!alive) return;
        setEvents(e);
        setResults(r);
      })
      .catch(() => alive && setEvents([]));
    return () => {
      alive = false;
    };
  }, [refreshKey]);
  if (!events) return <p>טוען…</p>;

  const today = dayOf(now());
  const T = GAME.parent.targets;
  const letters = countKnown(progress, "letter");
  const numbers = countKnown(progress, "number");
  const add = additionAccuracy(results, today);
  const days = playDaysThisWeek(events, today);
  const median = medianSessionMin(events, today);
  const kpis: { name: string; value: string; target: string; ok: boolean; id: string }[] = [
    { id: "letters", name: "אותיות ידועות", value: `${letters}/22`, target: `${T.letters}/22`, ok: letters >= T.letters },
    { id: "numbers", name: "מספרים ידועים", value: `${numbers}/10`, target: `${T.numbers}/10`, ok: numbers >= T.numbers },
    { id: "add", name: "דיוק חיבור (7 ימים)", value: pct(add), target: `≥ ${pct(T.addAccuracy)}`, ok: add !== null && add >= T.addAccuracy },
    { id: "days", name: "ימי משחק השבוע", value: String(days), target: `≥ ${T.playDays}`, ok: days >= T.playDays },
    {
      id: "median", name: "חציון סשן (דק')", value: median === null ? "–" : String(median), target: `${T.sessionMin[0]}–${T.sessionMin[1]}`,
      ok: median !== null && median >= T.sessionMin[0] && median <= T.sessionMin[1],
    },
  ];
  const perDay = minutesByDay(events, today);
  const maxMin = Math.max(1, ...perDay.map((d) => d.min));
  const perWorld = minutesByWorld(events, today);
  const stats = gameStats(events, today);
  const worlds = ["letters", "numbers", "english"];
  const acc = Object.fromEntries(worlds.map((w) => [w, accuracyByDayFor(results, w, today)]));

  return (
    <div className="flex flex-col gap-4">
      <Section title="מדדי יעד">
        <table className="w-full text-right text-lg" data-testid="kpis">
          <thead className="text-slate-400">
            <tr><th>מדד</th><th>עכשיו</th><th>יעד</th><th /></tr>
          </thead>
          <tbody>
            {kpis.map((k) => (
              <tr key={k.id} data-testid={`kpi-${k.id}`}>
                <td>{k.name}</td>
                <td data-testid={`kpi-${k.id}-value`}>{k.value}</td>
                <td>{k.target}</td>
                <td>{k.ok ? "✅" : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <ul className="mt-3 grid grid-cols-2 gap-1 text-slate-300">
          <li data-testid="kpi-asked">״ביקש לשחק״ השבוע: {askedToPlay(events, today)}</li>
          <li>מילים באנגלית ידועות: {countKnown(progress, "en")}/{EN_WORDS.length}</li>
          <li>דיוק מסלול (5 אחרונים): {pct(trackAccuracy(events))}</li>
        </ul>
      </Section>

      <Section title="אותיות, מספרים ואנגלית">
        <p className="mb-1 text-sm text-slate-400">אפור = חדש, כתום = מתרגל, ירוק = יודע</p>
        <Map items={LETTER_ORDER} world="letters" progress={progress} testId="map-letters" />
        <div className="h-2" />
        <Map items={NUMBER_ORDER.map(String)} world="numbers" progress={progress} testId="map-numbers" />
        <div className="h-2" />
        <Map items={EN_WORDS.map((w) => w.id)} world="english" progress={progress} testId="map-english" />
      </Section>

      <Section title="דקות משחק ליום (14 ימים)">
        <div className="flex h-40 items-end gap-1" data-testid="minutes-by-day">
          {perDay.map((d) => (
            <div key={d.day} className="flex flex-1 flex-col items-center justify-end gap-1">
              <span className="text-xs">{d.min || ""}</span>
              <div className="w-full rounded-t bg-sky-500" style={{ height: `${(d.min / maxMin) * 100}px` }} />
              <span className="text-[10px] text-slate-400">{d.day.slice(8)}</span>
            </div>
          ))}
        </div>
      </Section>

      <div className="grid grid-cols-2 gap-4">
        <Section title="דקות לפי עולם (שבוע)">
          <ul data-testid="minutes-by-world">
            {Object.keys(WORLD_NAMES).map((w) => (
              <li key={w}>{WORLD_NAMES[w]}: {perWorld[w] ?? 0}</li>
            ))}
          </ul>
        </Section>
        <Section title="משחקים (שבוע): התחילו / ננטשו">
          <ul data-testid="game-stats">
            {stats.length === 0 && <li className="text-slate-400">עוד אין נתונים</li>}
            {stats.map((g) => {
              const [w, id] = g.key.split(":");
              return (
                <li key={g.key}>
                  {WORLD_NAMES[w] ?? w} · {GAME_NAMES[id] ?? id}: {g.started} / {g.abandoned} ({pct(g.abandonRate)})
                </li>
              );
            })}
          </ul>
        </Section>
      </div>

      <Section title="דיוק בניסיון ראשון ליום">
        <table className="w-full text-center text-sm" data-testid="accuracy-by-day">
          <thead className="text-slate-400">
            <tr>
              <th className="text-right">יום</th>
              {worlds.map((w) => <th key={w}>{WORLD_NAMES[w]}</th>)}
            </tr>
          </thead>
          <tbody>
            {acc.letters.map((d, i) => (
              <tr key={d.day}>
                <td className="text-right">{d.day.slice(5)}</td>
                {worlds.map((w) => <td key={w}>{pct(acc[w][i].acc)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </Section>
    </div>
  );
}
