"use client";
// Parent gate (SPEC S11): a small gear that needs a 3-second press, then a multiplication
// exercise typed on a keypad. Only the right answer opens lib/parent/gate.
import { useRef, useState } from "react";
import { GAME } from "@/config/game";
import { seeded } from "@/lib/mission";
import { checkAnswer, makeExercise, parentGate, type Exercise } from "@/lib/parent/gate";
import { now } from "@/lib/time";

export function GearButton({ onOpen }: { onOpen: () => void }) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancel = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  return (
    <button
      type="button"
      aria-label="parent"
      data-testid="gear"
      className="absolute bottom-3 left-3 z-30 h-10 w-10 rounded-full text-2xl opacity-40"
      onPointerDown={() => {
        cancel();
        timer.current = setTimeout(onOpen, GAME.parent.holdMs);
      }}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onContextMenu={(e) => e.preventDefault()}
    >
      ⚙️
    </button>
  );
}

export function GateDialog({ onPass, onCancel }: { onPass: () => void; onCancel: () => void }) {
  const [ex, setEx] = useState<Exercise>(() => makeExercise(seeded(now())));
  const [typed, setTyped] = useState("");
  const [wrong, setWrong] = useState(false);
  const press = (k: string) => {
    setWrong(false);
    if (k === "⌫") setTyped((t) => t.slice(0, -1));
    else if (typed.length < 3) setTyped((t) => t + k);
  };
  const submit = () => {
    if (checkAnswer(ex, typed)) {
      parentGate.open(now());
      onPass();
      return;
    }
    // A new exercise each miss, so guessing doesn't get easier.
    setWrong(true);
    setTyped("");
    setEx(makeExercise(seeded(now() + 1)));
  };
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/90" dir="rtl" data-testid="gate">
      <div className="flex flex-col items-center gap-4 rounded-3xl bg-slate-800 p-8 text-white">
        <p className="text-2xl">כניסת הורה</p>
        <p className="text-4xl font-bold" dir="ltr" data-testid="gate-question">
          {ex.a} × {ex.b} = <span data-testid="gate-typed">{typed || "?"}</span>
        </p>
        {wrong && <p className="text-amber-300">לא נכון, נסו שוב</p>}
        <div className="grid grid-cols-3 gap-2" dir="ltr">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "✓"].map((k) => (
            <button
              key={k}
              type="button"
              data-testid={`gate-key-${k === "✓" ? "ok" : k === "⌫" ? "del" : k}`}
              className="h-16 w-16 rounded-xl bg-slate-700 text-2xl"
              onClick={() => (k === "✓" ? submit() : press(k))}
            >
              {k}
            </button>
          ))}
        </div>
        <button type="button" className="text-slate-400 underline" onClick={onCancel} data-testid="gate-cancel">
          ביטול
        </button>
      </div>
    </div>
  );
}
