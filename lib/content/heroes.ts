// Original hero concepts (SPEC appendix C) and the shop table (appendix E).
// The game uses HERO_ROSTER (4 of the 6); change it after the parent and Rani choose.

export type HeroId = "sufa" | "nitzotz" | "magneta" | "til" | "tzvi" | "zarkor";

export type Hero = {
  id: HeroId;
  name: string; // spoken (nikkud)
  female: boolean;
  power: string; // spoken
  colors: { suit: string; trim: string; skin: string; hair: string };
};

export const HEROES: Record<HeroId, Hero> = {
  sufa: { id: "sufa", name: "סוּפָה", female: true, power: "רָצָה כְּמוֹ מְעַרְבֹּלֶת רוּחַ",
    colors: { suit: "#19c3b4", trim: "#ffffff", skin: "#f2c9a0", hair: "#3a2a1a" } },
  nitzotz: { id: "nitzotz", name: "נִיצוֹץ", female: false, power: "מַשְׁאִיר שֹׁבֶל שֶׁל נִיצוֹצוֹת",
    colors: { suit: "#ff8a1f", trim: "#ffd84a", skin: "#e8b88a", hair: "#5a2b0c" } },
  magneta: { id: "magneta", name: "מַגְנֵטָה", female: true, power: "מוֹשֶׁכֶת בְּרָקִים מֵרָחוֹק",
    colors: { suit: "#8b4cf0", trim: "#ff7ac8", skin: "#d9a57a", hair: "#1c1030" } },
  til: { id: "til", name: "טִיל", female: false, power: "טָס עִם תַּרְמִיל רָקֵטָה",
    colors: { suit: "#9aa7b4", trim: "#3fd16b", skin: "#f0c49a", hair: "#2b2b2b" } },
  tzvi: { id: "tzvi", name: "צְבִי", female: false, power: "קוֹפֵץ מֵעַל כָּל מִכְשׁוֹל",
    colors: { suit: "#8a5a2b", trim: "#e3b23c", skin: "#c99668", hair: "#2a1a0e" } },
  zarkor: { id: "zarkor", name: "זַרְקוֹר", female: false, power: "רָץ עַל קֶרֶן אוֹר",
    colors: { suit: "#f4f8ff", trim: "#6fd3ff", skin: "#f2cfa8", hair: "#c9a64a" } },
};

/** The 4 heroes in the game, in shop order; the first is free. */
export const HERO_ROSTER: HeroId[] = ["sufa", "nitzotz", "magneta", "til"];

export type ShopKind = "hero" | "gear" | "power";
export type Lock = { level: number } | { knownLetters: number } | null;
export type ShopItem = { id: string; kind: ShopKind; name: string; female?: boolean; price: number; lock: Lock; icon: string };

const heroPrice = [0, 30, 40, 50];
const heroLock = [0, 2, 4, 6];

export const SHOP: ShopItem[] = [
  ...HERO_ROSTER.map((id, i): ShopItem => ({
    id: `hero:${id}`, kind: "hero", name: HEROES[id].name, female: HEROES[id].female,
    price: heroPrice[i], lock: heroLock[i] > 0 ? { level: heroLock[i] } : null, icon: "🦸",
  })),
  // Open from the start: something to buy after the first missions.
  { id: "cape", kind: "gear", name: "גְּלִימָה", female: true, price: 10, lock: null, icon: "🧣" },
  { id: "mask", kind: "gear", name: "מַסֵּכָה", female: true, price: 10, lock: null, icon: "🎭" },
  { id: "goggles", kind: "gear", name: "מִשְׁקְפֵי מְהִירוּת", price: 12, lock: null, icon: "🥽" },
  { id: "shoes", kind: "gear", name: "נַעֲלֵי רִיצָה", female: true, price: 12, lock: null, icon: "👟" },
  // Locked by the hero's level (stars), then bought with ברקים.
  { id: "sparks", kind: "gear", name: "נִיצוֹצוֹת", price: 15, lock: { level: 2 }, icon: "✨" },
  { id: "wings", kind: "gear", name: "כְּנָפַיִם", female: true, price: 15, lock: { level: 3 }, icon: "🪽" },
  { id: "crown", kind: "gear", name: "כֶּתֶר", price: 15, lock: { level: 4 }, icon: "👑" },
  { id: "goldcape", kind: "gear", name: "גְּלִימַת זָהָב", female: true, price: 20, lock: { level: 5 }, icon: "🏅" },
  { id: "power_trail", kind: "power", name: "שֹׁבֶל אוֹר", price: 12, lock: { level: 2 }, icon: "☄️" },
  { id: "power_rainbow", kind: "power", name: "קֶשֶׁת צְבָעִים", female: true, price: 12, lock: { level: 5 }, icon: "🌈" },
  { id: "power_stars", kind: "power", name: "כּוֹכָבִים", price: 12, lock: { level: 6 }, icon: "🌟" },
];

export const SHOP_BY_ID: Record<string, ShopItem> = Object.fromEntries(SHOP.map((s) => [s.id, s]));
