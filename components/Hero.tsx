"use client";
// Placeholder hero: layered SVG so any accessory fits any hero (SPEC S8). Final art comes later.
// The hero wears one item per shop category; `view` zooms on a part (the shop's item tiles).
import { useId } from "react";
import { HEROES, SHOP_BY_ID, type HeroId, type ShopCategory } from "@/lib/content/heroes";

export type HeroView = "full" | "head" | "hat" | "feet" | "aura";
export const VIEWS: Record<HeroView, [number, number, number, number]> = {
  full: [0, 0, 120, 160],
  head: [30, 10, 60, 50],
  hat: [22, -22, 76, 70],
  feet: [24, 112, 72, 46],
  aura: [-62, -14, 244, 182],
};
/** Which part of the hero shows each category best. */
export const VIEW_FOR: Record<ShopCategory, HeroView> = { cape: "full", face: "head", shoes: "feet", hat: "hat", power: "aura" };

const RAINBOW = ["#ff5b5b", "#ffb84d", "#fff15b", "#5bff8a", "#5bb8ff", "#b18cff"];
const star = (x: number, y: number, r: number) =>
  `M${x} ${y - r} L${x + r * 0.3} ${y - r * 0.3} L${x + r} ${y} L${x + r * 0.3} ${y + r * 0.3} L${x} ${y + r} L${x - r * 0.3} ${y + r * 0.3} L${x - r} ${y} L${x - r * 0.3} ${y - r * 0.3}Z`;
const bolt = (x: number, y: number, s: number) =>
  `M${x + 2 * s} ${y - 6 * s} L${x - 3 * s} ${y + 1 * s} L${x} ${y + 1 * s} L${x - 2 * s} ${y + 6 * s} L${x + 3 * s} ${y - 1 * s} L${x} ${y - 1 * s}Z`;
const heart = (x: number, y: number, s: number) =>
  `M${x} ${y + 3 * s} C${x - 6 * s} ${y - 1 * s} ${x - 3 * s} ${y - 6 * s} ${x} ${y - 2 * s} C${x + 3 * s} ${y - 6 * s} ${x + 6 * s} ${y - 1 * s} ${x} ${y + 3 * s}Z`;

const CAPES: Record<string, { fill: string; mark?: "star" | "bolt" | "flame" | "moon" | "diamond" }> = {
  cape: { fill: "#e23b5a" }, cape_blue: { fill: "#3b82f6" }, cape_green: { fill: "#22c55e" },
  cape_star: { fill: "#1e3a8a", mark: "star" }, cape_bolt: { fill: "#7c3aed", mark: "bolt" }, cape_flame: { fill: "#f97316", mark: "flame" },
  goldcape: { fill: "#f6c945" }, cape_rainbow: { fill: "rainbow" }, cape_night: { fill: "#111827", mark: "moon" },
  cape_diamond: { fill: "#67e8f9", mark: "diamond" },
};
const SHOES: Record<string, string> = {
  shoes: "#ff4d6d", shoes_blue: "#3b82f6", shoes_green: "#22c55e", shoes_yellow: "#facc15", boots: "#7c4a1e",
  shoes_light: "#f8fafc", shoes_wing: "#e0f2fe", shoes_rocket: "#64748b", shoes_gold: "#f6c945", shoes_bolt: "#1e293b",
};

export function Hero({ id, worn, stage = 0, size = 180, pose = "stand", view = "full" }: {
  id: HeroId; worn: readonly string[]; stage?: number; size?: number; pose?: "stand" | "run" | "cheer"; view?: HeroView;
}) {
  const uid = useId().replace(/:/g, "");
  const h = HEROES[id];
  const c = h.colors;
  // The last item put on in each category is the one he wears.
  const on = (cat: ShopCategory) => [...worn].reverse().find((w) => SHOP_BY_ID[w]?.cat === cat) ?? null;
  const capeId = on("cape");
  const face = on("face");
  const shoesId = on("shoes");
  const hat = on("hat");
  const power = on("power");
  const glow = ["none", "drop-shadow(0 0 8px #fff6a0)", "drop-shadow(0 0 14px #7df9ff)", "drop-shadow(0 0 20px #ff9bf5)"][Math.min(stage, 3)];
  const cape = capeId ? CAPES[capeId] : null;
  const shoe = shoesId ? SHOES[shoesId] : c.trim;
  const masked = face?.startsWith("mask");
  const arm = pose === "cheer" ? -60 : pose === "run" ? 30 : 10;
  const [vx, vy, vw, vh] = VIEWS[view];
  const wingsFill = power === "wings_gold" ? "#fde68a" : "#e9f4ff";
  const wingsStroke = power === "wings_gold" ? "#d4a017" : "#9cc7ff";

  return (
    <svg viewBox={`${vx} ${vy} ${vw} ${vh}`} width={size} height={(size * vh) / vw} style={{ filter: glow, overflow: view === "full" ? "visible" : "hidden" }}
      className={pose === "run" ? "hero-run" : pose === "cheer" ? "hero-cheer" : "hero-idle"} aria-hidden data-worn={worn.join(" ") || undefined}>
      <defs>
        <linearGradient id={`rb${uid}`} x1="0" x2="1">{RAINBOW.map((col, i) => <stop key={col} offset={i / (RAINBOW.length - 1)} stopColor={col} />)}</linearGradient>
        <linearGradient id={`fl${uid}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#facc15" /><stop offset="1" stopColor="#dc2626" /></linearGradient>
      </defs>
      {stage >= 2 && <ellipse cx="60" cy="150" rx="46" ry="7" fill={c.trim} opacity="0.35" />}

      {/* Powers behind the hero */}
      {power === "power_trail" && <path d="M10 120 Q-30 110 -60 125" stroke="#ffe27a" strokeWidth="8" fill="none" opacity="0.7" strokeLinecap="round" />}
      {power === "power_rainbow" && RAINBOW.slice(0, 5).map((col, i) => (
        <path key={col} d={`M20 ${100 + i * 5} Q-20 ${95 + i * 5} -55 ${105 + i * 5}`} stroke={col} strokeWidth="4" fill="none" />
      ))}
      {power === "power_fire" && <g className="sparkle">
        <path d="M30 128 Q0 110 -50 122 Q-20 128 -40 140 Q0 138 30 136Z" fill={`url(#fl${uid})`} opacity="0.9" />
        <path d="M30 108 Q5 96 -30 104 Q-5 110 30 116Z" fill="#fb923c" opacity="0.8" /></g>}
      {(power === "wings" || power === "wings_gold") && <g fill={wingsFill} stroke={wingsStroke} strokeWidth="2">
        <path d="M45 60 Q5 30 8 75 Q25 70 45 75Z" /><path d="M75 60 Q115 30 112 75 Q95 70 75 75Z" /></g>}

      {cape && <path d="M40 55 L80 55 L92 135 Q60 128 28 135 Z" fill={cape.fill === "rainbow" ? `url(#rb${uid})` : cape.fill} />}
      {cape?.mark === "star" && <g fill="#fde047"><path d={star(32, 118, 4)} /><path d={star(88, 112, 4)} /><path d={star(86, 128, 3)} /></g>}
      {cape?.mark === "bolt" && <g fill="#fde047"><path d={bolt(32, 120, 1.4)} /><path d={bolt(88, 120, 1.4)} /></g>}
      {cape?.mark === "flame" && <g fill="#fde047"><path d="M28 135 Q34 118 38 135Z" /><path d="M82 135 Q86 116 92 135Z" /></g>}
      {cape?.mark === "moon" && <g><circle cx="88" cy="116" r="5" fill="#fde68a" /><circle cx="90" cy="114" r="4.2" fill="#111827" /><path d={star(32, 120, 3)} fill="#fff" /></g>}
      {cape?.mark === "diamond" && <g fill="#fff" className="sparkle"><path d="M32 112 l3 5 -3 5 -3 -5z" /><path d="M88 118 l3 5 -3 5 -3 -5z" /><path d="M86 102 l2 3 -2 3 -2 -3z" /></g>}

      {/* legs and shoes */}
      {shoesId === "boots"
        ? <><rect x="44" y="105" width="14" height="38" rx="5" fill={c.suit} /><rect x="62" y="105" width="14" height="38" rx="5" fill={c.suit} />
          <rect x="43" y="124" width="16" height="20" rx="4" fill={shoe} /><rect x="61" y="124" width="16" height="20" rx="4" fill={shoe} /></>
        : <><rect x="45" y="105" width="12" height="35" rx="5" fill={c.suit} /><rect x="63" y="105" width="12" height="35" rx="5" fill={c.suit} /></>}
      {shoesId === "shoes_rocket" && <g className="sparkle"><path d="M44 148 L51 160 L58 148Z" fill="#fb923c" /><path d="M62 148 L69 160 L76 148Z" fill="#fb923c" /></g>}
      {shoesId === "shoes_light" && <g fill="#fef9c3" opacity="0.7"><ellipse cx="51" cy="143" rx="15" ry="9" /><ellipse cx="69" cy="143" rx="15" ry="9" /></g>}
      <ellipse cx="51" cy="143" rx="10" ry="6" fill={shoe} stroke={shoesId === "shoes_light" ? "#facc15" : "none"} strokeWidth="1.5" />
      <ellipse cx="69" cy="143" rx="10" ry="6" fill={shoe} stroke={shoesId === "shoes_light" ? "#facc15" : "none"} strokeWidth="1.5" />
      {shoesId === "shoes" && <><path d="M42 140 l-8 -4 M42 145 l-9 0" stroke="#fff" strokeWidth="2" /><path d="M60 140 l-8 -4" stroke="#fff" strokeWidth="2" /></>}
      {shoesId === "shoes_wing" && <g fill="#fff" stroke="#9cc7ff" strokeWidth="1.2"><path d="M42 140 Q32 130 34 142Z" /><path d="M78 140 Q88 130 86 142Z" /></g>}
      {shoesId === "shoes_bolt" && <g fill="#fde047"><path d={bolt(51, 143, 0.8)} /><path d={bolt(69, 143, 0.8)} /></g>}
      {shoesId === "shoes_gold" && <g fill="#fff" className="sparkle"><circle cx="47" cy="141" r="1.3" /><circle cx="73" cy="141" r="1.3" /></g>}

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

      {/* face */}
      {face === "mask" && <rect x="42" y="29" width="36" height="11" rx="5" fill="#222a55" />}
      {face === "mask_red" && <rect x="42" y="29" width="36" height="11" rx="5" fill="#dc2626" />}
      {face === "mask_gold" && <rect x="42" y="29" width="36" height="11" rx="5" fill="#f6c945" stroke="#b8860b" strokeWidth="1" />}
      {face === "mask_rainbow" && <rect x="42" y="29" width="36" height="11" rx="5" fill={`url(#rb${uid})`} />}
      {face === "mask_bolt" && <><rect x="42" y="29" width="36" height="11" rx="5" fill="#facc15" /><path d={bolt(60, 34, 0.9)} fill="#7c3aed" /></>}
      <circle cx="53" cy="35" r="2.6" fill={masked ? "#fff" : "#222"} />
      <circle cx="67" cy="35" r="2.6" fill={masked ? "#fff" : "#222"} />
      <path d="M53 44 Q60 49 67 44" stroke="#7a3b2a" strokeWidth="2" fill="none" strokeLinecap="round" />
      {face === "goggles" && <g fill="#7df9ff" stroke="#333" strokeWidth="2" opacity="0.9"><circle cx="52" cy="34" r="6" /><circle cx="68" cy="34" r="6" /><path d="M58 34 h4" /></g>}
      {face === "sunglasses" && <g fill="#111" stroke="#111" strokeWidth="1.5"><rect x="45" y="30" width="13" height="8" rx="3" /><rect x="62" y="30" width="13" height="8" rx="3" /><path d="M58 33 h4" /></g>}
      {face === "glasses_star" && <g fill="#facc15" stroke="#b45309" strokeWidth="1"><path d={star(52, 34, 7)} /><path d={star(68, 34, 7)} /></g>}
      {face === "glasses_heart" && <g fill="#f472b6" stroke="#be185d" strokeWidth="1"><path d={heart(52, 34, 1.5)} /><path d={heart(68, 34, 1.5)} /></g>}
      {face === "visor" && <><rect x="40" y="29" width="40" height="10" rx="5" fill="#ef4444" opacity="0.85" /><rect x="40" y="32" width="40" height="2" fill="#fecaca" className="sparkle" /></>}

      {/* hats */}
      {hat === "cap" && <><path d="M40 26 Q40 8 60 8 Q80 8 80 26Z" fill="#dc2626" /><path d="M40 26 L22 28 Q30 22 42 22Z" fill="#b91c1c" /></>}
      {hat === "headband" && <><rect x="39" y="19" width="42" height="7" rx="3" fill="#22c55e" /><path d="M81 22 l9 -5 M81 24 l10 3" stroke="#22c55e" strokeWidth="3" strokeLinecap="round" /></>}
      {(hat === "helmet" || hat === "helmet_bolt" || hat === "helmet_gold") && <path d="M38 30 Q38 6 60 6 Q82 6 82 30 L78 30 Q76 16 60 16 Q44 16 42 30Z"
        fill={hat === "helmet_gold" ? "#f6c945" : "#2563eb"} stroke={hat === "helmet_gold" ? "#b8860b" : "#1e3a8a"} strokeWidth="1.5" />}
      {hat === "helmet_bolt" && <path d={bolt(60, 11, 0.9)} fill="#fde047" />}
      {hat === "helmet_gold" && <circle cx="60" cy="10" r="2" fill="#fff" className="sparkle" />}
      {hat === "antenna" && <g stroke="#334155" strokeWidth="2"><path d="M50 16 L44 -2" /><path d="M70 16 L76 -2" /><circle cx="44" cy="-3" r="4" fill="#f472b6" /><circle cx="76" cy="-3" r="4" fill="#38bdf8" /></g>}
      {hat === "crown" && <path d="M45 16 L48 4 L54 12 L60 2 L66 12 L72 4 L75 16 Z" fill="#ffd23f" stroke="#c99700" strokeWidth="1.5" />}
      {hat === "crown_diamond" && <><path d="M43 17 L46 1 L53 11 L60 -2 L67 11 L74 1 L77 17 Z" fill="#e5e7eb" stroke="#64748b" strokeWidth="1.5" />
        <g className="sparkle"><path d="M60 4 l3 4 -3 4 -3 -4z" fill="#38bdf8" /><circle cx="49" cy="12" r="2" fill="#f472b6" /><circle cx="71" cy="12" r="2" fill="#4ade80" /></g></>}
      {hat === "hat_star" && <><path d="M40 20 L60 -18 L80 20Z" fill="#4c1d95" /><rect x="36" y="17" width="48" height="6" rx="3" fill="#6d28d9" />
        <g fill="#fde047"><path d={star(58, 2, 3.5)} /><path d={star(66, 12, 2.5)} /><path d={star(51, 13, 2.5)} /></g></>}
      {hat === "halo" && <ellipse cx="60" cy="4" rx="18" ry="5" fill="none" stroke="#fde047" strokeWidth="4" className="sparkle" />}

      {/* powers around the hero */}
      {power === "sparks" && <g fill="#fff36b" className="sparkle">
        <path d="M14 50 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" /><path d="M104 40 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" /><path d="M100 110 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" /></g>}
      {power === "power_stars" && <g fill="#ffe27a">{[[0, 20], [110, 15], [5, 100], [115, 95]].map(([x, y]) => <path key={`${x}${y}`} d={star(x, y, 6)} className="sparkle" />)}</g>}
      {power === "power_bubbles" && <g fill="#bae6fd" fillOpacity="0.35" stroke="#e0f2fe" strokeWidth="1.5">{[[6, 30, 8], [112, 50, 10], [0, 95, 6], [116, 120, 7], [100, 8, 5]].map(([x, y, r]) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} className="sparkle" />)}</g>}
      {power === "power_hearts" && <g fill="#f472b6">{[[4, 40], [114, 30], [8, 110], [112, 105]].map(([x, y]) => <path key={`${x}${y}`} d={heart(x, y, 1.6)} className="sparkle" />)}</g>}
      {power === "power_electric" && <g stroke="#fde047" strokeWidth="3" fill="none" strokeLinejoin="round" className="sparkle">
        <path d="M10 30 l8 8 -6 4 8 8" /><path d="M110 40 l-8 8 6 4 -8 8" /><path d="M14 100 l8 6 -6 4 8 6" /><path d="M106 96 l-8 6 6 4 -8 6" /></g>}
    </svg>
  );
}
