// Shop items, prices and locks (appendix E). Tune after the first week of real play.
export type ItemKind = "hero" | "gear" | "power";

export type Lock =
  | { type: "none" }
  | { type: "level"; level: number }
  | { type: "knownLetters"; count: number };

export interface ShopItem {
  id: string;
  kind: ItemKind;
  /** Spoken name (niqqud, voice only). */
  name: string;
  /** Spoken price word (niqqud), used in the item's voice line. */
  priceWord: string;
  price: number;
  lock: Lock;
  /** Gear slot on the hero (gear only). */
  slot?: "cape" | "mask" | "glasses" | "shoes" | "sparks" | "wings" | "crown";
  pic: string;
}

const none: Lock = { type: "none" };
const lvl = (level: number): Lock => ({ type: "level", level });

export const SHOP: ShopItem[] = [
  { id: "hero_nitzotz", kind: "hero", name: "נִיצוֹץ", price: 30, priceWord: "שְׁלוֹשִׁים", lock: lvl(2), pic: "🦸" },
  { id: "hero_til", kind: "hero", name: "טִיל", price: 40, priceWord: "אַרְבָּעִים", lock: lvl(4), pic: "🦸" },
  { id: "hero_zarkor", kind: "hero", name: "זַרְקוֹר", price: 50, priceWord: "חֲמִשִּׁים", lock: lvl(6), pic: "🦸" },
  { id: "cape", kind: "gear", slot: "cape", name: "גְּלִימַת גִּבּוֹר", price: 10, priceWord: "עֲשָׂרָה", lock: none, pic: "🧣" },
  { id: "mask", kind: "gear", slot: "mask", name: "מַסֵּכַת גִּבּוֹר", price: 10, priceWord: "עֲשָׂרָה", lock: none, pic: "🎭" },
  { id: "glasses", kind: "gear", slot: "glasses", name: "מִשְׁקְפֵי מְהִירוּת", price: 12, priceWord: "שְׁנֵים עָשָׂר", lock: lvl(2), pic: "🥽" },
  { id: "shoes", kind: "gear", slot: "shoes", name: "נַעֲלֵי רִיצָה", price: 12, priceWord: "שְׁנֵים עָשָׂר", lock: lvl(2), pic: "👟" },
  { id: "sparks", kind: "gear", slot: "sparks", name: "נִיצוֹצוֹת", price: 15, priceWord: "חֲמִשָּׁה עָשָׂר", lock: lvl(3), pic: "✨" },
  { id: "wings", kind: "gear", slot: "wings", name: "כְּנָפַיִם", price: 15, priceWord: "חֲמִשָּׁה עָשָׂר", lock: lvl(5), pic: "🪽" },
  { id: "crown", kind: "gear", slot: "crown", name: "כֶּתֶר", price: 15, priceWord: "חֲמִשָּׁה עָשָׂר", lock: { type: "knownLetters", count: 11 }, pic: "👑" },
  { id: "gold_cape", kind: "gear", slot: "cape", name: "גְּלִימַת זָהָב", price: 20, priceWord: "עֶשְׂרִים", lock: { type: "knownLetters", count: 22 }, pic: "🏅" },
  { id: "power_light", kind: "power", name: "שֹׁבֶל אוֹר", price: 12, priceWord: "שְׁנֵים עָשָׂר", lock: lvl(3), pic: "💫" },
  { id: "power_wind", kind: "power", name: "סוּפַת רוּחַ", price: 12, priceWord: "שְׁנֵים עָשָׂר", lock: lvl(5), pic: "🌪️" },
  { id: "power_turbo", kind: "power", name: "קְפִיצַת טוּרְבּוֹ", price: 12, priceWord: "שְׁנֵים עָשָׂר", lock: lvl(7), pic: "🚀" },
];
