"use client";
// Shared corner controls: home, coins, parent gate.
import { useRef, useState } from "react";
import { CONFIG } from "@/lib/config";
import { say, sfx } from "@/lib/audio";
import { useGame, type Screen } from "./GameContext";

export function Coins({ value }: { value?: number }) {
  const { state } = useGame();
  return (
    <div aria-label="coins" data-coins={value ?? state.coins} className="flex items-center gap-2 rounded-full bg-indigo-950/70 px-4 py-2 text-3xl font-black text-yellow-300 ring-2 ring-yellow-300/60">
      <span>⚡</span><span dir="ltr">{value ?? state.coins}</span>
    </div>
  );
}

/** Back one step: a single tap, on every screen except the city (parent's rule, 2026-12-24). */
export function BackButton({ to }: { to: Screen }) {
  const { go } = useGame();
  return (
    <button type="button" aria-label="back" onClick={() => { sfx.whoosh(); go(to); say("back"); }}
      className="flex h-20 w-20 items-center justify-center rounded-full bg-white/25 shadow-lg ring-4 ring-white/60 active:scale-95">
      <svg viewBox="0 0 40 40" width="46" height="46" aria-hidden>
        <path d="M8 20 H30 M21 10 L31 20 L21 30" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

/** Parent gate: hold the small gear for 3 seconds, then solve a multiplication (SPEC S11). */
export function ParentGate() {
  const { go } = useGame();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState<[number, number]>([7, 3]);
  const [answer, setAnswer] = useState("");
  const t = useRef<ReturnType<typeof setTimeout> | null>(null);
  const down = () => {
    t.current = setTimeout(() => {
      setQ([3 + Math.floor(Math.random() * 7), 3 + Math.floor(Math.random() * 7)]);
      setAnswer("");
      setOpen(true);
    }, CONFIG.parent.gateHoldMs);
  };
  const up = () => { if (t.current) clearTimeout(t.current); };
  const submit = (v: string) => {
    if (Number(v) === q[0] * q[1]) { setOpen(false); go({ name: "parent" }); }
    else if (v.length >= String(q[0] * q[1]).length) setOpen(false);
  };
  return (
    <>
      <button type="button" aria-label="parent" onPointerDown={down} onPointerUp={up} onPointerLeave={up} onPointerCancel={up} onContextMenu={(e) => e.preventDefault()}
        className="flex h-11 w-11 items-center justify-center rounded-full text-2xl opacity-40">⚙️</button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70" dir="rtl">
          <div className="rounded-2xl bg-white p-6 text-center text-slate-900">
            <p className="mb-2 text-lg">כניסת הורה</p>
            <p className="mb-4 text-4xl font-bold" dir="ltr">{q[0]} × {q[1]} = {answer || "?"}</p>
            <div className="grid grid-cols-3 gap-2" dir="ltr">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => (
                <button key={d} type="button" aria-label={`digit-${d}`} className="h-14 w-16 rounded-lg bg-slate-200 text-2xl"
                  onClick={() => { const v = answer + d; setAnswer(v); submit(v); }}>{d}</button>
              ))}
              <button type="button" className="col-span-2 h-14 rounded-lg bg-slate-300 text-lg" onClick={() => setOpen(false)}>ביטול</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
