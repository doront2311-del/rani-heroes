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
      <LevelBadge level={level + 1} size={44} />
    </div>
  );
}

/** The level sign: a star with the level number. The same sign marks shop locks, so they match. */
export function LevelBadge({ level, size = 44 }: { level: number; size?: number }) {
  return (
    <span className="relative inline-flex items-center justify-center" style={{ width: size, height: size }} aria-label={`level-${level}`}>
      <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden>
        <path d="M12 1.5l3.1 6.5 7 .8-5.2 4.8 1.4 7-6.3-3.6-6.3 3.6 1.4-7L1.9 8.8l7-.8z" fill="#fbbf24" stroke="#fff" strokeWidth="1.2" />
      </svg>
      <span className="absolute font-black text-indigo-950" style={{ fontSize: size * 0.42, marginTop: size * 0.06 }}>{level}</span>
    </span>
  );
}
