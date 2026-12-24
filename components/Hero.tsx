"use client";
// Placeholder hero: layered SVG so any accessory fits any hero (SPEC S8). Final art comes later.
import { HEROES, type HeroId } from "@/lib/content/heroes";

export function Hero({ id, worn, stage = 0, size = 180, pose = "stand" }: {
  id: HeroId; worn: readonly string[]; stage?: number; size?: number; pose?: "stand" | "run" | "cheer";
}) {
  const h = HEROES[id];
  const c = h.colors;
  const has = (x: string) => worn.includes(x);
  const glow = ["none", "drop-shadow(0 0 8px #fff6a0)", "drop-shadow(0 0 14px #7df9ff)", "drop-shadow(0 0 20px #ff9bf5)"][Math.min(stage, 3)];
  const cape = has("goldcape") ? "#f6c945" : has("cape") ? "#e23b5a" : null;
  const arm = pose === "cheer" ? -60 : pose === "run" ? 30 : 10;
  return (
    <svg viewBox="0 0 120 160" width={size} height={(size * 160) / 120} style={{ filter: glow, overflow: "visible" }}
      className={pose === "run" ? "hero-run" : pose === "cheer" ? "hero-cheer" : "hero-idle"} aria-hidden>
      {stage >= 2 && <ellipse cx="60" cy="150" rx="46" ry="7" fill={c.trim} opacity="0.35" />}
      {has("power_trail") && <path d="M10 120 Q-30 110 -60 125" stroke="#ffe27a" strokeWidth="8" fill="none" opacity="0.7" strokeLinecap="round" />}
      {has("power_rainbow") && ["#ff5b5b", "#ffb84d", "#fff15b", "#5bff8a", "#5bb8ff"].map((col, i) => (
        <path key={col} d={`M20 ${100 + i * 5} Q-20 ${95 + i * 5} -55 ${105 + i * 5}`} stroke={col} strokeWidth="4" fill="none" />
      ))}
      {has("wings") && <g fill="#e9f4ff" stroke="#9cc7ff" strokeWidth="2">
        <path d="M45 60 Q5 30 8 75 Q25 70 45 75Z" /><path d="M75 60 Q115 30 112 75 Q95 70 75 75Z" /></g>}
      {cape && <path d="M40 55 L80 55 L92 135 Q60 128 28 135 Z" fill={cape} />}
      {/* legs */}
      <rect x="45" y="105" width="12" height="35" rx="5" fill={c.suit} />
      <rect x="63" y="105" width="12" height="35" rx="5" fill={c.suit} />
      <ellipse cx="51" cy="143" rx="10" ry="6" fill={has("shoes") ? "#ff4d6d" : c.trim} />
      <ellipse cx="69" cy="143" rx="10" ry="6" fill={has("shoes") ? "#ff4d6d" : c.trim} />
      {has("shoes") && <><path d="M42 140 l-8 -4 M42 145 l-9 0" stroke="#fff" strokeWidth="2" /><path d="M60 140 l-8 -4" stroke="#fff" strokeWidth="2" /></>}
      {/* body */}
      <rect x="40" y="55" width="40" height="55" rx="14" fill={c.suit} />
      <rect x="40" y="96" width="40" height="7" fill={c.trim} />
      <circle cx="60" cy="76" r="9" fill={c.trim} />
      <circle cx="60" cy="76" r="4" fill={c.suit} />
      {/* arms */}
      <rect x="26" y="58" width="11" height="34" rx="5" fill={c.suit} transform={`rotate(${arm} 32 60)`} />
      <rect x="83" y="58" width="11" height="34" rx="5" fill={c.suit} transform={`rotate(${-arm} 88 60)`} />
      {/* head */}
      <circle cx="60" cy="35" r="20" fill={c.skin} />
      <path d={h.female ? "M38 35 Q38 10 60 12 Q84 10 82 35 Q80 22 60 22 Q40 22 38 35 M80 28 Q96 40 88 62" : "M40 30 Q42 12 60 13 Q80 12 80 30 Q72 20 60 21 Q48 20 40 30"}
        fill={c.hair} stroke={c.hair} strokeWidth={h.female ? 4 : 0} strokeLinecap="round" />
      {has("mask") ? <rect x="42" y="29" width="36" height="11" rx="5" fill="#222a55" /> : null}
      <circle cx="53" cy="35" r="2.6" fill={has("mask") ? "#fff" : "#222"} />
      <circle cx="67" cy="35" r="2.6" fill={has("mask") ? "#fff" : "#222"} />
      <path d="M53 44 Q60 49 67 44" stroke="#7a3b2a" strokeWidth="2" fill="none" strokeLinecap="round" />
      {has("goggles") && <g fill="#7df9ff" stroke="#333" strokeWidth="2" opacity="0.9"><circle cx="52" cy="34" r="6" /><circle cx="68" cy="34" r="6" /><path d="M58 34 h4" /></g>}
      {has("crown") && <path d="M45 16 L48 4 L54 12 L60 2 L66 12 L72 4 L75 16 Z" fill="#ffd23f" stroke="#c99700" strokeWidth="1.5" />}
      {has("sparks") && <g fill="#fff36b" className="sparkle">
        <path d="M14 50 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" /><path d="M104 40 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" /><path d="M100 110 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" /></g>}
      {has("power_stars") && <g fill="#ffe27a">{[[0, 20], [110, 15], [5, 100], [115, 95]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="4" className="sparkle" />)}</g>}
    </svg>
  );
}
