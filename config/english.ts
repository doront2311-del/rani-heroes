// English words (appendix B): heard only, never written on screen.
export interface EnWord {
  id: string;
  /** Hebrew word (with niqqud) used in the teaching line. */
  he: string;
  pic: string;
  /** Feminine Hebrew noun ("זֹאת" instead of "זֶה"). */
  fem: boolean;
}

export interface EnCategory {
  id: string;
  /** Spoken category name (Hebrew, with niqqud). */
  name: string;
  pic: string;
  words: EnWord[];
}

function e(id: string, he: string, a: boolean | string, b?: string): EnWord {
  return typeof a === "string" ? { id, he, pic: a, fem: false } : { id, he, pic: b!, fem: a };
}

export const EN_CATEGORIES: EnCategory[] = [
  { id: "animals", name: "חַיּוֹת", pic: "🐾", words: [e("dog", "כֶּלֶב", "🐶"), e("cat", "חָתוּל", "🐱"), e("fish", "דָּג", "🐟"), e("bird", "צִפּוֹר", true, "🐦"), e("cow", "פָּרָה", true, "🐄"), e("lion", "אַרְיֵה", "🦁"), e("duck", "בַּרְוָז", "🦆")] },
  { id: "food", name: "אֹכֶל", pic: "🍽️", words: [e("apple", "תַּפּוּחַ", "🍎"), e("banana", "בָּנָנָה", true, "🍌"), e("milk", "חָלָב", "🥛"), e("cake", "עוּגָה", true, "🎂"), e("egg", "בֵּיצָה", true, "🥚")] },
  { id: "colors", name: "צְבָעִים", pic: "🎨", words: [e("red", "אָדֹם", "🔴"), e("blue", "כָּחֹל", "🔵"), e("yellow", "צָהֹב", "🟡"), e("green", "יָרֹק", "🟢"), e("pink", "וָרֹד", "🩷")] },
  { id: "vehicles", name: "כְּלֵי תַּחְבּוּרָה", pic: "🚦", words: [e("car", "מְכוֹנִית", true, "🚗"), e("bus", "אוֹטוֹבּוּס", "🚌"), e("train", "רַכֶּבֶת", true, "🚂"), e("plane", "מָטוֹס", "✈️"), e("boat", "סִירָה", true, "⛵")] },
  { id: "body", name: "הַגּוּף", pic: "🧍", words: [e("hand", "יָד", true, "✋"), e("eye", "עַיִן", true, "👁️"), e("nose", "אַף", "👃"), e("foot", "רֶגֶל", true, "🦶"), e("ear", "אֹזֶן", true, "👂")] },
  { id: "home", name: "צַעֲצוּעִים וּבַיִת", pic: "🧸", words: [e("ball", "כַּדּוּר", "⚽"), e("sun", "שֶׁמֶשׁ", true, "☀️"), e("book", "סֵפֶר", "📖"), e("hat", "כּוֹבַע", "🎩"), e("bed", "מִטָּה", true, "🛏️")] },
];

export const EN_WORDS: EnWord[] = EN_CATEGORIES.flatMap((c) => c.words);
