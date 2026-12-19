"use client";
// Shared "pick 1 of 3–4" view (engine E3). Wrong taps wiggle and stay; no X, no red.
import { useState, type ReactNode } from "react";
import type { Assist } from "@/lib/mission";

export interface Choice {
  id: string;
  correct: boolean;
  content: ReactNode;
  /** Optional voice key said when tapped (e.g. the number's name). */
  voice?: string;
}

export default function ChoiceGrid({
  choices,
  assist,
  locked,
  onPick,
  size = 150,
}: {
  choices: Choice[];
  assist: Assist;
  locked: boolean;
  onPick: (c: Choice) => void;
  size?: number;
}) {
  const [tried, setTried] = useState<string[]>([]);
  const [shake, setShake] = useState<string | null>(null);
  const wrong = choices.filter((c) => !c.correct);
  // Hint removes one wrong option (one not yet tried first); "together" leaves only the answer lit.
  const faded = new Set<string>();
  if (assist === "hint" || assist === "together") {
    const pick = wrong.find((c) => !tried.includes(c.id)) ?? wrong[0];
    if (pick) faded.add(pick.id);
  }
  if (assist === "together") wrong.forEach((c) => faded.add(c.id));

  return (
    <div className="flex flex-wrap items-center justify-center gap-8" data-testid="choices">
      {choices.map((c) => {
        const isFaded = faded.has(c.id);
        return (
          <button
            key={c.id}
            type="button"
            data-testid="choice"
            data-correct={c.correct}
            disabled={locked || isFaded}
            onClick={() => {
              if (!c.correct) {
                setTried((t) => [...t, c.id]);
                setShake(c.id);
                setTimeout(() => setShake(null), 1300);
              }
              onPick(c);
            }}
            className={`flex items-center justify-center rounded-3xl bg-white/95 text-slate-900 shadow-lg transition-opacity duration-300
              ${isFaded ? "opacity-20" : ""} ${assist === "together" && c.correct ? "anim-glow ring-4 ring-yellow-300" : ""}
              ${shake === c.id ? "anim-wiggle" : ""}`}
            style={{ width: size, height: size, fontSize: size * 0.55 }}
          >
            {c.content}
          </button>
        );
      })}
    </div>
  );
}
