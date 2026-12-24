"use client";
// Hero level progress: fills toward the next level's badge; no numbers to read (SPEC S17).
import { CONFIG } from "@/lib/config";
import { levelFromStars, levelProgress } from "@/lib/economy";

export function LevelBar({ stars, width = 260, animateFrom }: { stars: number; width?: number; animateFrom?: number }) {
  const p = levelProgress(stars, CONFIG.levels);
  const from = animateFrom === undefined ? p : levelFromStars(animateFrom, CONFIG.levels) === levelFromStars(stars, CONFIG.levels) ? levelProgress(animateFrom, CONFIG.levels) : 0;
  const level = levelFromStars(stars, CONFIG.levels);
  return (
    <div className="flex items-center gap-2" style={{ width }} aria-label="level-bar" data-level={level}>
      <div className="relative h-6 flex-1 overflow-hidden rounded-full bg-white/20 ring-2 ring-white/40">
        <div className="levelbar-fill absolute inset-y-0 right-0 rounded-full bg-gradient-to-l from-yellow-300 to-amber-500"
          style={{ ["--from" as string]: `${from * 100}%`, width: `${p * 100}%` }} />
      </div>
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-400 text-lg font-black text-indigo-950 ring-2 ring-white">
        ⭐
      </div>
    </div>
  );
}
