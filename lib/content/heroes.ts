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
/** Shop tabs. The hero wears one item from each category at a time. */
export type ShopCategory = "cape" | "face" | "shoes" | "hat" | "power";
export const SHOP_CATEGORIES: { id: ShopCategory; icon: string; name: string }[] = [
  { id: "cape", icon: "🦸", name: "גְּלִימוֹת" },
  { id: "face", icon: "🥽", name: "מַסֵּכוֹת וּמִשְׁקָפַיִם" },
  { id: "shoes", icon: "👟", name: "נַעֲלַיִם" },
  { id: "hat", icon: "👑", name: "כּוֹבָעִים וּכְתָרִים" },
  { id: "power", icon: "✨", name: "כּוֹחוֹת" },
];
export type Lock = { level: number } | { knownLetters: number } | null;
export type ShopItem = { id: string; kind: ShopKind; cat?: ShopCategory; name: string; female?: boolean; price: number; lock: Lock; icon: string };

const heroPrice = [0, 30, 40, 50];
const heroLock = [0, 2, 4, 6];

// Each category: three items open from the start, then rarer ones by hero level, low to high.
// Items from mvp keep their price (their voice line says it). [id, name, price, level (0 = open)]
const ITEMS: Record<ShopCategory, [string, string, number, number][]> = {
  cape: [
    ["cape", "גְּלִימָה", 10, 0], ["cape_blue", "גְּלִימָה כְּחֻלָּה", 10, 0], ["cape_green", "גְּלִימָה יְרֻקָּה", 12, 0],
    ["cape_star", "גְּלִימַת כּוֹכָבִים", 12, 2], ["cape_bolt", "גְּלִימַת בָּרָק", 15, 3], ["cape_flame", "גְּלִימַת אֵשׁ", 15, 5],
    ["goldcape", "גְּלִימַת זָהָב", 20, 7], ["cape_rainbow", "גְּלִימַת קֶשֶׁת", 20, 9], ["cape_night", "גְּלִימַת לַיְלָה", 25, 11],
    ["cape_diamond", "גְּלִימַת יַהֲלוֹמִים", 30, 14],
  ],
  face: [
    ["mask", "מַסֵּכָה", 10, 0], ["mask_red", "מַסֵּכָה אֲדֻמָּה", 10, 0], ["goggles", "מִשְׁקְפֵי מְהִירוּת", 12, 0],
    ["sunglasses", "מִשְׁקְפֵי שֶׁמֶשׁ", 12, 2], ["mask_bolt", "מַסֵּכַת בָּרָק", 15, 3], ["glasses_star", "מִשְׁקְפֵי כּוֹכָבִים", 15, 5],
    ["glasses_heart", "מִשְׁקְפֵי לֵב", 20, 7], ["visor", "מִשְׁקְפֵי לֵייזֶר", 20, 9], ["mask_gold", "מַסֵּכַת זָהָב", 25, 11],
    ["mask_rainbow", "מַסֵּכַת קֶשֶׁת", 30, 14],
  ],
  shoes: [
    ["shoes_blue", "נַעֲלַיִם כְּחֻלּוֹת", 8, 0], ["shoes_green", "נַעֲלַיִם יְרֻקּוֹת", 10, 0], ["shoes", "נַעֲלֵי רִיצָה", 12, 0],
    ["shoes_yellow", "נַעֲלַיִם צְהֻבּוֹת", 12, 2], ["boots", "מַגָּפַיִם", 15, 3], ["shoes_light", "נַעֲלֵי אוֹר", 15, 5],
    ["shoes_wing", "נַעֲלַיִם עִם כְּנָפַיִם", 20, 7], ["shoes_rocket", "נַעֲלֵי טִיל", 20, 9], ["shoes_gold", "נַעֲלֵי זָהָב", 25, 11],
    ["shoes_bolt", "נַעֲלֵי בָּרָק", 30, 14],
  ],
  hat: [
    ["cap", "כּוֹבַע מִצְחִיָּה", 8, 0], ["headband", "סֶרֶט רִיצָה", 10, 0], ["helmet", "קַסְדָּה", 12, 0],
    ["antenna", "אַנְטֶנּוֹת", 12, 2], ["helmet_bolt", "קַסְדַּת בָּרָק", 15, 3], ["crown", "כֶּתֶר", 15, 5],
    ["hat_star", "כּוֹבַע כּוֹכָבִים", 20, 7], ["helmet_gold", "קַסְדַּת זָהָב", 20, 9], ["halo", "טַבַּעַת אוֹר", 25, 11],
    ["crown_diamond", "כֶּתֶר יַהֲלוֹמִים", 30, 14],
  ],
  power: [
    ["power_bubbles", "בּוּעוֹת", 8, 0], ["power_hearts", "לְבָבוֹת", 10, 0], ["power_trail", "שֹׁבֶל אוֹר", 12, 0],
    ["power_stars", "כּוֹכָבִים", 12, 2], ["power_rainbow", "קֶשֶׁת צְבָעִים", 12, 3], ["sparks", "נִיצוֹצוֹת", 15, 5],
    ["wings", "כְּנָפַיִם", 15, 7], ["power_electric", "זֶרֶם חַשְׁמַל", 20, 9], ["power_fire", "שֹׁבֶל אֵשׁ", 25, 11],
    ["wings_gold", "כַּנְפֵי זָהָב", 30, 14],
  ],
};

export const SHOP: ShopItem[] = [
  ...HERO_ROSTER.map((id, i): ShopItem => ({
    id: `hero:${id}`, kind: "hero", name: HEROES[id].name, female: HEROES[id].female,
    price: heroPrice[i], lock: heroLock[i] > 0 ? { level: heroLock[i] } : null, icon: "🦸",
  })),
  ...SHOP_CATEGORIES.flatMap(({ id: cat, icon }) => ITEMS[cat].map(([id, name, price, level]): ShopItem => ({
    id, kind: cat === "power" ? "power" : "gear", cat, name, price, lock: level > 0 ? { level } : null, icon,
  }))),
];

export const SHOP_BY_ID: Record<string, ShopItem> = Object.fromEntries(SHOP.map((s) => [s.id, s]));
