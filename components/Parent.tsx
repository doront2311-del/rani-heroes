"use client";
// Parent screen, behind the gate (SPEC S11). Text is fine here: the parent reads.
import { useEffect, useRef, useState } from "react";
import { CONFIG } from "@/lib/config";
import { LETTER_BY_CH } from "@/lib/content/letters";
import { HEROES, type HeroId } from "@/lib/content/heroes";
import { levelFromStars } from "@/lib/economy";
import { weakestOpen } from "@/lib/learning";
import { countSince, firstTryAccuracy, gameStats, minutesByDay, sessionDaysInWeek } from "@/lib/kpi";
import { initialState, knownLetters, rec, type GameState } from "@/lib/game/state";
import { deleteAll, exportBackup, importBackup, loadEvents, logEvent } from "@/lib/storage";
import { localDay } from "@/lib/time";
import type { GameEvent } from "@/lib/game/state";
import { useGame } from "./GameContext";

const GAME_NAMES: Record<string, string> = { write: "כתיבה", catch: "בועות", picture: "תמונות", memory: "זיכרון" };
const STATE_COLOR = { new: "bg-slate-200 text-slate-500", practicing: "bg-amber-200 text-amber-900", known: "bg-green-300 text-green-900" };
const dayOf = (iso: string) => localDay(new Date(iso));

export function Parent() {
  const { state, update, go, today } = useGame();
  const [events, setEvents] = useState<GameEvent[]>([]);
  const [note, setNote] = useState("");
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => { loadEvents().then(setEvents); }, []);

  const t = today();
  const minutes = minutesByDay(events, t, dayOf);
  const maxMin = Math.max(20, ...minutes.map((m) => m.minutes));
  const games = gameStats(events);
  const acc = firstTryAccuracy(events, t, dayOf);
  const known = knownLetters(state);
  const s = state.settings;
  const set = (patch: Partial<GameState["settings"]>) => update((x) => ({ ...x, settings: { ...x.settings, ...patch } }));
  const flash = (m: string) => { setNote(m); setTimeout(() => setNote(""), 2500); };

  async function download() {
    const blob = new Blob([await exportBackup()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `rani-heroes-backup-${t}.json`;
    a.click();
  }

  return (
    <div className="h-full w-full overflow-y-auto bg-slate-50 p-6 text-slate-900" dir="rtl" aria-label="parent-screen" style={{ userSelect: "text" }}>
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">מסך הורה</h1>
          <button type="button" className="rounded-lg bg-indigo-600 px-5 py-3 text-lg text-white" onClick={() => go({ name: "city" })}>חזרה למשחק</button>
        </header>
        {note && <p className="rounded bg-green-100 p-3">{note}</p>}

        <section className="grid grid-cols-4 gap-3">
          <Stat label="אותיות ידועות" value={`${known}/22`} />
          <Stat label="דיוק ניסיון ראשון (7 ימים)" value={acc === null ? "–" : `${Math.round(acc * 100)}%`} />
          <Stat label="ימי משחק השבוע" value={`${sessionDaysInWeek(events, t, dayOf)}/5`} />
          <Stat label="'ביקש לשחק' השבוע" value={String(countSince(events, "parent_asked_to_play", t, dayOf))} />
        </section>

        <section>
          <h2 className="mb-2 text-xl font-bold">מפת אותיות</h2>
          <p className="mb-2 text-sm text-slate-500">אפור = חדשה · צהוב = מתאמן · ירוק = יודע. לחיצה על אות סוגרת או פותחת אותה.</p>
          <div className="flex flex-wrap gap-2">
            {CONFIG.letters.order.map((ch) => {
              const r = rec(state, ch);
              const closed = s.closedLetters.includes(ch);
              return (
                <button key={ch} type="button" title={`${r.attempts} ניסיונות`}
                  onClick={() => set({ closedLetters: closed ? s.closedLetters.filter((c) => c !== ch) : [...s.closedLetters, ch] })}
                  className={`h-14 w-14 rounded-lg text-3xl font-bold ${STATE_COLOR[r.state]} ${closed ? "line-through opacity-40" : ""}`}>{LETTER_BY_CH[ch].ch}</button>
              );
            })}
          </div>
        </section>

        <section>
          <h2 className="mb-2 text-xl font-bold">דקות משחק ביום (14 ימים)</h2>
          <div className="flex h-40 items-end gap-1 rounded-lg bg-white p-3">
            {minutes.map((m) => (
              <div key={m.day} className="flex flex-1 flex-col items-center justify-end gap-1">
                <span className="text-xs">{m.minutes || ""}</span>
                <div className="w-full rounded-t bg-indigo-400" style={{ height: `${(m.minutes / maxMin) * 100}%` }} />
                <span className="text-[10px] text-slate-500">{m.day.slice(8)}</span>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-2 text-xl font-bold">משחקים</h2>
          <table className="w-full rounded-lg bg-white text-right">
            <thead><tr className="border-b"><th className="p-2">משחק</th><th>התחיל</th><th>סיים</th><th>יצא באמצע</th></tr></thead>
            <tbody>
              {Object.entries(games).map(([g, v]) => (
                <tr key={g} className="border-b"><td className="p-2">{GAME_NAMES[g] ?? g}</td><td>{v.started}</td><td>{v.finished}</td><td>{v.abandoned}</td></tr>
              ))}
            </tbody>
          </table>
        </section>

        <section>
          <h2 className="mb-2 text-xl font-bold">גיבורים</h2>
          <ul className="flex gap-4">
            {(Object.keys(state.heroes) as HeroId[]).map((id) => (
              <li key={id} className="rounded-lg bg-white p-3">{HEROES[id].name.replace(/[\u0591-\u05C7]/g, "")}: רמה {levelFromStars(state.heroes[id]!.stars, CONFIG.levels)} ({state.heroes[id]!.stars} כוכבים)</li>
            ))}
          </ul>
        </section>

        <section className="space-y-3 rounded-lg bg-white p-4">
          <h2 className="text-xl font-bold">הגדרות</h2>
          <label className="flex items-center gap-3">אורך סשן:
            {([15, 20, 25] as const).map((m) => (
              <button key={m} type="button" onClick={() => set({ softLimitMin: m })} className={`rounded px-4 py-2 ${s.softLimitMin === m ? "bg-indigo-600 text-white" : "bg-slate-200"}`}>{m} דק׳</button>
            ))}
          </label>
          <Toggle label="לאפשר כתיבה באצבע" on={s.allowFingerInWriting} set={(v) => set({ allowFingerInWriting: v })} />
          <Toggle label="קול על כל כפתור (נגיעה ראשונה משמיעה, שנייה נכנסת)" on={s.buttonVoice} set={(v) => set({ buttonVoice: v })} />
          <Toggle label="פחות אנימציות" on={s.reduceMotion} set={(v) => set({ reduceMotion: v })} />
        </section>

        <section className="flex flex-wrap gap-3">
          <Action onClick={() => { logEvent("parent_asked_to_play"); flash("נרשם: רני ביקש לשחק"); }}>רני ביקש לשחק</Action>
          <Action onClick={() => { update((x) => ({ ...x, extendDay: t, extendMin: (x.extendDay === t ? x.extendMin : 0) + CONFIG.session.extendMin })); flash(`הוארך ב־${CONFIG.session.extendMin} דקות להיום`); }}>הארכה של {CONFIG.session.extendMin} דקות</Action>
          <Action onClick={() => { update((x) => ({ ...x, coins: x.coins + 10 })); flash("נוספו 10 ברקים"); }}>+10 ברקים</Action>
          <Action onClick={() => { update((x) => ({ ...x, heroes: { ...x.heroes, [x.activeHero]: { stars: (x.heroes[x.activeHero]?.stars ?? 0) + 10 } } })); flash("נוספו 10 כוכבים לגיבור הפעיל"); }}>+10 כוכבים</Action>
          <Action onClick={() => {
            update((x) => {
              const current = x.golden.letters?.item;
              const others = CONFIG.letters.order.filter((c) => c !== current);
              const item = weakestOpen(others, x.letters, CONFIG.letters.maxPracticing, x.settings.closedLetters);
              return { ...x, golden: { ...x.golden, letters: { day: t, item, done: false } } };
            });
            flash("משימת הזהב הוחלפה");
          }}>החלפת משימת זהב</Action>
        </section>

        <section className="flex flex-wrap gap-3 rounded-lg bg-white p-4">
          <h2 className="w-full text-xl font-bold">גיבוי</h2>
          <p className="w-full text-sm text-slate-500">הכול שמור רק בטאבלט. מחיקת נתוני Chrome מוחקת את ההתקדמות, אז כדאי להוריד גיבוי מדי פעם.</p>
          <Action onClick={download}>הורדת גיבוי</Action>
          <Action onClick={() => file.current?.click()}>שחזור מגיבוי</Action>
          <input ref={file} type="file" accept="application/json" className="hidden" onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            try { const st = await importBackup(await f.text()); update(() => st); setEvents(await loadEvents()); flash("הגיבוי שוחזר"); }
            catch { flash("זה לא קובץ גיבוי של המשחק"); }
          }} />
          <Action danger onClick={async () => {
            if (!confirm("למחוק את כל ההתקדמות, הברקים והקניות? אי אפשר לבטל.")) return;
            await deleteAll();
            update(() => initialState());
            setEvents([]);
            flash("כל הנתונים נמחקו");
          }}>מחיקת כל הנתונים</Action>
        </section>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return <div className="rounded-lg bg-white p-4"><div className="text-sm text-slate-500">{label}</div><div className="text-3xl font-bold">{value}</div></div>;
}
function Toggle({ label, on, set }: { label: string; on: boolean; set: (v: boolean) => void }) {
  return <label className="flex items-center gap-3"><input type="checkbox" className="h-6 w-6" checked={on} onChange={(e) => set(e.target.checked)} />{label}</label>;
}
function Action({ children, onClick, danger }: { children: React.ReactNode; onClick: () => void; danger?: boolean }) {
  return <button type="button" onClick={onClick} className={`rounded-lg px-4 py-3 ${danger ? "bg-red-600 text-white" : "bg-slate-200"}`}>{children}</button>;
}
