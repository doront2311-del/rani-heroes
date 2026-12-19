"use client";
// Parent settings (SPEC S11). Each change is one transaction through the data provider, behind the gate.
import { GAME } from "@/config/game";
import { LETTER_ORDER } from "@/config/letters";
import { grant } from "@/lib/economy";
import type { SavedSettings, SavedState } from "@/lib/store/schema";
import { useGameData } from "../data";
import { Btn, Section, useAct, WORLD_NAMES } from "./shared";

const TOGGLES: { key: keyof SavedSettings; label: string }[] = [
  { key: "muted", label: "השתקת קול וצלילים" },
  { key: "voiceOnButtons", label: "קול בלחיצה על כפתורים" },
  { key: "reduceMotion", label: "הפחתת אנימציות" },
  { key: "allowFingerInWriting", label: "כתיבה גם באצבע" },
];

type LetterMode = "auto" | "open" | "closed";

export default function ParentSettings({
  sessionActive,
  onExtend,
  onReplaceGolden,
}: {
  sessionActive: boolean;
  onExtend: () => void;
  onReplaceGolden: (world: string) => void;
}) {
  const { state, change } = useGameData();
  const act = useAct();
  const set = (fn: (s: SavedState) => SavedState) => act(() => change((s) => ({ state: fn(s) })));
  const setSetting = <K extends keyof SavedSettings>(k: K, v: SavedSettings[K]) => set((s) => ({ ...s, settings: { ...s.settings, [k]: v } }));

  const modeOf = (l: string): LetterMode =>
    state.parent.closedLetters.includes(l) ? "closed" : state.parent.openLetters.includes(l) ? "open" : "auto";
  const cycleLetter = (l: string) =>
    set((s) => {
      const next: LetterMode = { auto: "open", open: "closed", closed: "auto" }[modeOf(l)] as LetterMode;
      const open = s.parent.openLetters.filter((x) => x !== l);
      const closed = s.parent.closedLetters.filter((x) => x !== l);
      if (next === "open") open.push(l);
      if (next === "closed") closed.push(l);
      return { ...s, parent: { ...s.parent, openLetters: open, closedLetters: closed } };
    });
  const toggleWorld = (w: string) =>
    set((s) => {
      const closed = s.parent.closedWorlds.includes(w) ? s.parent.closedWorlds.filter((x) => x !== w) : [...s.parent.closedWorlds, w];
      return { ...s, parent: { ...s.parent, closedWorlds: closed } };
    });

  return (
    <div className="flex flex-col gap-4">
      <Section title="זמן משחק">
        <div className="flex flex-wrap items-center gap-2">
          <span>אורך סשן (דקות):</span>
          {GAME.parent.sessionOptions.map((m) => (
            <Btn key={m} testId={`session-${m}`} tone={state.settings.sessionMin === m ? "main" : "plain"} onClick={() => setSetting("sessionMin", m)}>
              {m}
            </Btn>
          ))}
          <Btn testId="extend" disabled={!sessionActive} onClick={() => act(onExtend)}>
            הארכה של {GAME.session.extendMin} דקות לסשן הנוכחי
          </Btn>
        </div>
      </Section>

      <Section title="קול ותצוגה">
        <div className="flex flex-col gap-2">
          {TOGGLES.map((t) => (
            <label key={t.key} className="flex items-center gap-3 text-lg">
              <input
                type="checkbox"
                className="h-6 w-6"
                data-testid={`toggle-${t.key}`}
                checked={state.settings[t.key] as boolean}
                onChange={(e) => setSetting(t.key, e.target.checked as never)}
              />
              {t.label}
            </label>
          ))}
        </div>
      </Section>

      <Section title="עולמות">
        <div className="flex flex-wrap gap-2">
          {Object.keys(WORLD_NAMES).map((w) => {
            const closed = state.parent.closedWorlds.includes(w);
            return (
              <Btn key={w} testId={`world-${w}`} tone={closed ? "danger" : "plain"} onClick={() => toggleWorld(w)}>
                {WORLD_NAMES[w]}: {closed ? "סגור" : "פתוח"}
              </Btn>
            );
          })}
        </div>
      </Section>

      <Section title="אותיות (לחיצה מחליפה: אוטומטי → פתוחה עכשיו → סגורה)">
        <div className="flex flex-wrap gap-1">
          {LETTER_ORDER.map((l) => {
            const m = modeOf(l);
            return (
              <button
                key={l}
                type="button"
                data-testid={`letter-mode-${l}`}
                data-mode={m}
                onClick={() => cycleLetter(l)}
                className={`h-12 w-12 rounded-lg text-2xl ${m === "open" ? "bg-emerald-600" : m === "closed" ? "bg-rose-800 line-through" : "bg-slate-600"}`}
              >
                {l}
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="ברקים, כוכבים ומשימות זהב">
        <div className="flex flex-wrap items-center gap-2">
          <span data-testid="parent-balance">⚡ {state.coins} · ⭐ {state.heroes[state.activeHero]?.stars ?? 0}</span>
          <Btn testId="grant-coins" onClick={() => set((s) => grant(s, GAME.parent.grantCoins, 0))}>+{GAME.parent.grantCoins} ברקים</Btn>
          <Btn testId="grant-stars" onClick={() => set((s) => grant(s, 0, GAME.parent.grantStars))}>+{GAME.parent.grantStars} כוכבים לגיבור הפעיל</Btn>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span>החלפת משימת הזהב של היום:</span>
          {["letters", "numbers", "english"].map((w) => (
            <Btn key={w} testId={`golden-${w}`} onClick={() => act(() => onReplaceGolden(w))}>
              {WORLD_NAMES[w]} ({state.golden.items[w] ?? "–"})
            </Btn>
          ))}
        </div>
      </Section>
    </div>
  );
}
