"use client";
// Engine E2 "catch while running": runners cross the screen in lanes; tap the right one.
// Nothing is lost if it gets away: it just comes round again.
import { useState, type ReactNode } from "react";
import { GAME } from "@/config/game";
import type { Assist } from "@/lib/mission";

export interface Runner {
  id: string;
  correct: boolean;
  content: ReactNode;
}

export default function Catch({
  runners,
  level,
  assist,
  locked,
  onPick,
}: {
  runners: Runner[];
  level: number;
  assist: Assist;
  locked: boolean;
  onPick: (correct: boolean) => void;
}) {
  const [tried, setTried] = useState<string[]>([]);
  const slow = assist === "hint" || assist === "together" ? 1.8 : 1;
  const base = GAME.catch.crossSec[Math.min(2, Math.max(0, level - 1))] * slow;
  const wrong = runners.filter((r) => !r.correct);
  const faded = new Set<string>();
  if (assist === "hint") faded.add((wrong.find((r) => !tried.includes(r.id)) ?? wrong[0])?.id ?? "");
  if (assist === "together") wrong.forEach((r) => faded.add(r.id));

  return (
    <div className="relative h-[70vh] w-[calc(100vw-18rem)] overflow-hidden rounded-3xl bg-sky-950/60" data-testid="catch">
      {runners.map((r, i) => (
        <button
          key={r.id}
          type="button"
          data-testid="choice"
          data-correct={r.correct}
          disabled={locked || faded.has(r.id)}
          onClick={() => {
            if (!r.correct) setTried((t) => [...t, r.id]);
            onPick(r.correct);
          }}
          className={`absolute flex h-28 w-28 items-center justify-center rounded-full bg-white text-6xl text-slate-900 shadow-lg
            ${faded.has(r.id) ? "opacity-20" : ""} ${assist === "together" && r.correct ? "anim-glow" : ""}`}
          style={{
            top: `${8 + (i * 84) / Math.max(1, runners.length)}%`,
            animation: `cross ${base + i * 0.7}s linear ${-i * 1.3}s infinite`,
            animationPlayState: locked ? "paused" : "running",
          }}
        >
          {r.content}
        </button>
      ))}
    </div>
  );
}
