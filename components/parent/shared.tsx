"use client";
// Shared bits for the parent screen. Every parent action goes through `act`, which
// checks the gate first (and closes the screen if it timed out).
import { createContext, useContext, type ReactNode } from "react";
import { GateClosedError, parentGate } from "@/lib/parent/gate";
import { now } from "@/lib/time";

const LockCtx = createContext<() => void>(() => undefined);
export const ParentLock = LockCtx.Provider;

export function useAct() {
  const lock = useContext(LockCtx);
  return function act<T>(fn: () => T): T | undefined {
    try {
      parentGate.require(now());
    } catch (e) {
      if (e instanceof GateClosedError) {
        lock();
        return undefined;
      }
      throw e;
    }
    return fn();
  };
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl bg-slate-800 p-4">
      <h2 className="mb-3 text-xl font-bold">{title}</h2>
      {children}
    </section>
  );
}

export function Btn({ children, onClick, testId, tone = "plain", disabled }: { children: ReactNode; onClick: () => void; testId?: string; tone?: "plain" | "main" | "danger"; disabled?: boolean }) {
  const c = tone === "main" ? "bg-sky-600" : tone === "danger" ? "bg-rose-700" : "bg-slate-600";
  return (
    <button type="button" disabled={disabled} data-testid={testId} onClick={onClick} className={`rounded-xl px-4 py-2 text-lg ${c} disabled:opacity-40`}>
      {children}
    </button>
  );
}

export const pct = (x: number | null) => (x === null ? "–" : `${Math.round(x * 100)}%`);
export const WORLD_NAMES: Record<string, string> = { letters: "אותיות", numbers: "מספרים", english: "אנגלית", track: "מסלול" };
export const GAME_NAMES: Record<string, string> = {
  trace: "כתיבה", catch: "תפיסה", picquiz: "תמונה לאות", puzzle: "פאזל", board: "לוח צלילים", drag: "גרירה", memory: "זיכרון",
  count: "ספירה", add: "חיבור", dots: "חיבור נקודות", dice: "קוביה", where: "איפה", track: "מסלול", maze: "מבוך",
};
