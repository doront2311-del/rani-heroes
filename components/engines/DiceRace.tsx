"use client";
// Engine E9 "dice race": roll the die, then tap the cell the hero lands on (count the steps).
// The hero hops there one step at a time, saying each number. Wrong cell = gentle retry.
import { useRef, useState } from "react";
import { GAME } from "@/config/game";
import { getVoice } from "@/lib/audio";
import { playSfx } from "@/lib/audio/sfx";
import type { Assist } from "@/lib/mission";
import Hero from "../Hero";

const PIPS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[25, 25], [50, 50], [75, 75]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[25, 25], [75, 25], [50, 50], [25, 75], [75, 75]],
  6: [[28, 22], [72, 22], [28, 50], [72, 50], [28, 78], [72, 78]],
};

export function Die({ value, rolling }: { value: number; rolling?: boolean }) {
  return (
    <svg viewBox="0 0 100 100" width="150" height="150" className={rolling ? "anim-wiggle" : "anim-pop"} data-testid="die" data-value={value}>
      <rect x="4" y="4" width="92" height="92" rx="18" fill="#fff" stroke="#334155" strokeWidth="3" />
      {(PIPS[value] ?? []).map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="9" fill="#0f172a" />
      ))}
    </svg>
  );
}

/** Snake layout: rows of 8 cells, alternating direction, read right-to-left first (RTL). */
function cellPos(i: number): [number, number] {
  const row = Math.floor(i / 8);
  const col = i % 8;
  const x = row % 2 === 0 ? 7 - col : col;
  return [x, row];
}

export default function DiceRace({
  start,
  roll,
  heroId,
  numVoice,
  assist,
  locked,
  onAnswer,
}: {
  start: number;
  roll: number;
  heroId: string;
  numVoice: (n: number) => string;
  assist: Assist;
  locked: boolean;
  onAnswer: (correct: boolean) => void;
}) {
  const cells = GAME.dice.boardCells;
  const [rolled, setRolled] = useState(false);
  const [pos, setPos] = useState(start);
  const target = (start + roll) % cells;
  const moving = useRef(false);

  const doRoll = () => {
    if (rolled || locked) return;
    playSfx("whoosh");
    setRolled(true);
    getVoice().say(["dice_move"]);
  };

  const pick = async (i: number) => {
    if (!rolled || locked || moving.current) return;
    if (i !== target) {
      onAnswer(false);
      return;
    }
    moving.current = true;
    for (let s = 1; s <= roll; s++) {
      setPos((start + s) % cells);
      playSfx("tap");
      await getVoice().say(numVoice(s));
      await new Promise((r) => setTimeout(r, GAME.dice.hopMs));
    }
    onAnswer(true);
  };

  const hint = assist === "hint" || assist === "together";
  return (
    <div className="flex items-center gap-10" data-testid="dice-race" data-target={target}>
      <button type="button" onClick={doRoll} data-testid="roll" disabled={rolled} className="rounded-3xl">
        {rolled ? <Die value={roll} /> : <span className="flex h-[150px] w-[150px] items-center justify-center rounded-3xl bg-white text-8xl anim-glow">🎲</span>}
      </button>
      <div className="relative grid grid-cols-8 gap-2">
        {Array.from({ length: cells }, (_, i) => {
          const [x, y] = cellPos(i);
          const steps = (i - start + cells) % cells;
          const lit = hint && rolled && steps > 0 && steps <= roll;
          return (
            <button
              key={i}
              type="button"
              data-testid="cell"
              data-index={i}
              onClick={() => void pick(i)}
              className={`relative flex h-20 w-20 items-center justify-center rounded-2xl text-3xl
                ${i === cells - 1 ? "bg-yellow-300" : "bg-slate-700"} ${lit ? "ring-4 ring-sky-300" : ""}
                ${assist === "together" && i === target ? "anim-glow" : ""}`}
              style={{ gridColumn: x + 1, gridRow: y + 1 }}
            >
              {i === cells - 1 ? "🏁" : ""}
              {i === pos && (
                <span className="absolute -top-8">
                  <Hero heroId={heroId} size={56} mood="idle" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
