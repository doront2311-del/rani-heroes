"use client";
// Level progress bar (SPEC S17): fills toward the next level, hero face on one side,
// next-level star on the other. No numbers.
import { levelProgress } from "@/lib/economy";
import { useGameData } from "../data";

export default function LevelBar({ width = 220 }: { width?: number }) {
  const { state } = useGameData();
  const { frac, level } = levelProgress(state.heroes[state.activeHero]?.stars ?? 0);
  return (
    <div className="flex items-center gap-2" data-testid="level-bar" data-frac={frac.toFixed(2)} data-level={level}>
      <span className="text-3xl">🦸</span>
      <div className="relative h-5 overflow-hidden rounded-full bg-slate-700" style={{ width }}>
        <div className="absolute inset-y-0 right-0 rounded-full bg-yellow-300 transition-[width] duration-1000 ease-out" style={{ width: `${frac * 100}%` }} />
      </div>
      <span className="text-3xl">⭐</span>
    </div>
  );
}
