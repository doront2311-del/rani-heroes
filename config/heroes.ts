// Original speed heroes (appendix C; picked by the parent 2026-12-19). Placeholder SVG shapes
// until the Claude Design pass. Nothing here may echo existing characters.
export interface HeroDef {
  id: string;
  /** Spoken name (niqqud, voice only). */
  name: string;
  /** Spoken power description. */
  power: string;
  colors: { suit: string; accent: string; trim: string };
  /** Feminine hero ("זֹאת"). */
  fem: boolean;
}

export const HEROES: HeroDef[] = [
  { id: "sufa", name: "סוּפָה", power: "רָצָה כְּמוֹ מְעַרְבֹּלֶת רוּחַ", colors: { suit: "#14b8a6", accent: "#f8fafc", trim: "#0f766e" }, fem: true },
  { id: "nitzotz", name: "נִיצוֹץ", power: "מַשְׁאִיר שֹׁבֶל שֶׁל נִיצוֹצוֹת", colors: { suit: "#f97316", accent: "#facc15", trim: "#9a3412" }, fem: false },
  { id: "til", name: "טִיל", power: "טָס עִם תַּרְמִיל רָקֶטָה עַל הַגַּב", colors: { suit: "#94a3b8", accent: "#22c55e", trim: "#334155" }, fem: false },
  { id: "zarkor", name: "זַרְקוֹר", power: "רָץ עַל קֶרֶן אוֹר", colors: { suit: "#f8fafc", accent: "#7dd3fc", trim: "#0369a1" }, fem: false },
];

export const FREE_HERO = "sufa";
