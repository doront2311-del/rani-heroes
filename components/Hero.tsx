"use client";
// Placeholder layered hero (SPEC S8): body, mask, cape, shoes, effect layers so gear can be
// swapped per slot. Simple shapes only until the Claude Design pass.
import { HEROES, type HeroDef } from "@/config/heroes";
import { SHOP, type ShopItem } from "@/config/shop";

export type HeroMood = "idle" | "cheer" | "hint" | "run";
type Slot = NonNullable<ShopItem["slot"]>;

const moodClass: Record<HeroMood, string> = {
  idle: "anim-idle",
  cheer: "anim-cheer",
  hint: "anim-wiggle",
  run: "anim-run",
};

export function heroById(id: string): HeroDef {
  return HEROES.find((h) => h.id === id) ?? HEROES[0];
}

export default function Hero({
  heroId,
  items = [],
  tier = 0,
  powers = [],
  mood = "idle",
  size = 160,
  moodKey = 0,
}: {
  heroId: string;
  /** Worn shop items (gear ids). */
  items?: string[];
  /** Look tier: every GAME.levels.visualEvery levels the hero glows more. */
  tier?: number;
  /** Owned speed powers (shown as effects). */
  powers?: string[];
  mood?: HeroMood;
  size?: number;
  /** Change to replay the mood animation. */
  moodKey?: number;
}) {
  const h = heroById(heroId);
  const c = h.colors;
  const gear = items.map((id) => SHOP.find((i) => i.id === id)?.slot).filter(Boolean) as Slot[];
  const has = (s: Slot) => gear.includes(s);
  const capeColor = items.includes("gold_cape") ? "#facc15" : c.trim;
  return (
    <svg
      key={`${mood}-${moodKey}`}
      viewBox="0 0 100 120"
      width={size}
      height={size * 1.2}
      className={moodClass[mood]}
      data-testid="hero"
      data-hero={h.id}
      data-mood={mood}
      aria-hidden
    >
      {/* look tier: aura grows every few levels */}
      {tier > 0 && <ellipse cx="50" cy="62" rx={34 + tier * 4} ry={50 + tier * 3} fill={c.accent} opacity={0.18 + Math.min(0.3, tier * 0.08)} />}
      {powers.includes("power_light") && <path d="M95 70 L70 66 L95 62" fill="none" stroke="#fde047" strokeWidth="3" strokeLinecap="round" />}
      {powers.includes("power_wind") && <path d="M4 100 q10 -8 20 0 q10 8 20 0" fill="none" stroke="#bae6fd" strokeWidth="3" strokeLinecap="round" />}
      {powers.includes("power_turbo") && <g stroke="#fb923c" strokeWidth="2.5" strokeLinecap="round"><path d="M92 50 L100 50" /><path d="M90 58 L100 58" /><path d="M92 66 L100 66" /></g>}
      {/* effect layer */}
      {has("sparks") && (
        <g fill="#fde047">
          <circle cx="12" cy="40" r="3" /><circle cx="88" cy="30" r="2.5" /><circle cx="84" cy="80" r="3" /><circle cx="16" cy="88" r="2" />
        </g>
      )}
      {has("wings") && (
        <g fill="#e0f2fe" stroke={c.trim} strokeWidth="1.5">
          <path d="M30 55 Q5 35 8 70 Q20 62 32 68 Z" /><path d="M70 55 Q95 35 92 70 Q80 62 68 68 Z" />
        </g>
      )}
      {/* cape layer */}
      {has("cape") && <path d="M32 52 L22 104 L78 104 L68 52 Z" fill={capeColor} opacity="0.9" />}
      {/* body */}
      <rect x="34" y="50" width="32" height="40" rx="12" fill={c.suit} stroke={c.trim} strokeWidth="2" />
      <path d="M44 62 L56 62 L50 74 Z" fill={c.accent} />
      <rect x="37" y="88" width="10" height="20" rx="4" fill={c.suit} />
      <rect x="53" y="88" width="10" height="20" rx="4" fill={c.suit} />
      {/* shoes */}
      <g fill={has("shoes") ? c.accent : c.trim}>
        <rect x="33" y="105" width="16" height="8" rx="4" /><rect x="51" y="105" width="16" height="8" rx="4" />
      </g>
      {/* head */}
      <circle cx="50" cy="32" r="20" fill="#f1c9a5" stroke={c.trim} strokeWidth="2" />
      <path d="M30 30 Q50 6 70 30 Q60 18 50 18 Q40 18 30 30 Z" fill={c.suit} />
      {/* mask */}
      {has("mask") && <rect x="32" y="27" width="36" height="9" rx="4.5" fill={c.trim} />}
      <circle cx="43" cy="32" r="2.6" fill={has("mask") ? "#fff" : "#1e293b"} />
      <circle cx="57" cy="32" r="2.6" fill={has("mask") ? "#fff" : "#1e293b"} />
      {has("glasses") && (
        <g fill="none" stroke={c.accent} strokeWidth="2">
          <circle cx="43" cy="32" r="5" /><circle cx="57" cy="32" r="5" /><path d="M48 32 L52 32" />
        </g>
      )}
      <path d="M44 41 Q50 46 56 41" fill="none" stroke="#1e293b" strokeWidth="2" strokeLinecap="round" />
      {has("crown") && <path d="M37 14 L40 4 L46 11 L50 2 L54 11 L60 4 L63 14 Z" fill="#facc15" stroke="#a16207" strokeWidth="1" />}
    </svg>
  );
}
