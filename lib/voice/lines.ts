// Every voice line in the game, by key. public/audio/<key>.mp3 is the parent's cloned voice;
// the same text is the text-to-speech fallback and the input to scripts/voice.ts.
// The child's name appears only here (SPEC S14).
import { LETTERS, lk } from "../content/letters.ts";
import { HEROES, SHOP, SHOP_CATEGORIES } from "../content/heroes.ts";

export const CHILD_NAME = "רָנִי";

const NUMBER_WORDS: Record<number, string> = {
  1: "אַחַת", 2: "שְׁתַּיִם", 3: "שָׁלוֹשׁ", 4: "אַרְבַּע", 5: "חָמֵשׁ", 6: "שֵׁשׁ", 7: "שֶׁבַע", 8: "שְׁמוֹנֶה",
  9: "תֵּשַׁע", 10: "עֶשֶׂר", 12: "שְׁתֵּים עֶשְׂרֵה", 15: "חֲמֵשׁ עֶשְׂרֵה", 20: "עֶשְׂרִים", 30: "שְׁלוֹשִׁים",
  25: "עֶשְׂרִים וְחָמֵשׁ", 40: "אַרְבָּעִים", 50: "חֲמִשִּׁים",
};

export function priceWord(n: number): string {
  const w = NUMBER_WORDS[n];
  if (!w) throw new Error(`No spoken word for price ${n}; add it to NUMBER_WORDS`);
  return w;
}

// Lines recorded for mvp-v1. Keys and texts are kept so the existing files stay valid.
function legacyLines(L: Record<string, string>) {
  const n = CHILD_NAME;
  const old: Record<string, { name: string; power: string; price?: string }> = {
    zik: { name: "זִיק", power: "מְהִירוּת עַל" },
    barkan: { name: "בָּרְקָן", power: "חַשְׁמַל וּבְרָקִים" },
    turbo: { name: "טוּרְבּוֹ", power: "רוּחַ סְעָרָה", price: "מֵאָה וַחֲמִשִּׁים" },
    shavit: { name: "שָׁבִיט", power: "אוֹר כּוֹכָבִים", price: "מֵאָה וַחֲמִשִּׁים" },
  };
  L.pick_hero = `${n}, אֵיזֶה גִּבּוֹר אַתָּה רוֹצֶה?`;
  for (const [k, h] of Object.entries(old)) {
    L[`hero_${k}`] = `זֶה ${h.name}! הַכֹּחַ שֶׁלּוֹ: ${h.power}. לִבְחֹר בּוֹ? תִּלְחַץ עוֹד פַּעַם!`;
    L[`hello_${k}`] = `הַיי ${n}! זֶה ${h.name}. בּוֹא נִתְאַמֵּן בְּיַחַד!`;
    L[`demo_${k}`] = `תִּרְאֶה אֵיךְ ${h.name} עוֹשֶׂה אֶת זֶה.`;
    if (h.price) L[`herobuy_${k}`] = `${h.name}! הַכֹּחַ שֶׁלּוֹ: ${h.power}. ${h.price} בְּרָקִים. לִקְנוֹת? תִּלְחַץ עוֹד פַּעַם!`;
  }
  L.try_again = "כִּמְעַט! בּוֹא נְנַסֶּה שׁוּב.";
  L.hint = "תִּסְתַּכֵּל, אֲנִי מַרְאֶה לְךָ אֶת הַדֶּרֶךְ.";
  L.your_turn = "עַכְשָׁיו אַתָּה!";
  [
    "וָאוּ {n}, זֶה הָיָה מָהִיר כְּמוֹ בָּרָק!", "כׇּל הַכָּבוֹד {n}!", "מְעֻלֶּה! אַתָּה גִּבּוֹר אֲמִתִּי!",
    "יֵשׁ! עוֹד בָּרָק בִּשְׁבִילְךָ!", "אֵיזֶה יוֹפִי! מַמְשִׁיכִים!", "בּוּם! הִצְלַחְתָּ!",
  ].forEach((p, i) => { L[`praise_${i}`] = p.replace("{n}", n); });
  L.task_done_star = "וָאוּ! עָשִׂיתָ אֶת זֶה לְבַד! קִבַּלְתָּ כּוֹכָב וְהַרְבֵּה בְּרָקִים!";
  L.task_done = "כׇּל הַכָּבוֹד! הִרְוַחְתָּ עוֹד בְּרָקִים!";
  L.how_many = "כַּמָּה בְּרָקִים יֵשׁ? בּוֹא נִסְפֹּר! תִּגַּע בְּכׇל בָּרָק.";
  L.session_end = `${n}, אַתָּה גִּבּוֹר-עַל! נִתְרָאֶה מָחָר!`;
  L.hub_q = `${n}, מָה נְשַׂחֵק? עִבְרִית, אַנְגְּלִית אוֹ מִסְפָּרִים?`;
  L.w_he = "עִבְרִית! אֵיזֶה מִשְׂחָק?";
  L.w_en = "אַנְגְּלִית! אֵיזֶה מִשְׂחָק?";
  L.w_num = "מִסְפָּרִים! אֵיזֶה מִשְׂחָק?";
  L.w_trip = "מַסַּע גִּבּוֹרִים! יוֹצְאִים לַדֶּרֶךְ!";
  for (const g of LETTERS) {
    const k = lk(g.ch);
    const word = g.words[0].w;
    L[`${k}_intro`] = `בּוֹא נְצַיֵּר אֶת הָאוֹת ${g.name}! ${g.name}, כְּמוֹ ${word}. מַתְחִילִים מֵהַנְּקֻדָּה הַיְּרֻקָּה.`;
    L[`${k}_again`] = `עוֹד פַּעַם ${g.name}!`;
    L[`${k}_find`] = `אֵיפֹה הָאוֹת ${g.name}?`;
    L[`${k}_show`] = `הִנֵּה הָאוֹת ${g.name}! תִּלְחַץ עָלֶיהָ.`;
    L[`${k}_name`] = `זֹאת ${g.name}.`;
    L[`${k}_like_q`] = `הָאוֹת ${g.name}. ${g.name}, כְּמוֹ מָה? תִּמְצָא אֶת הַתְּמוּנָה!`;
    L[`${k}_like`] = `${g.name}, כְּמוֹ ${word}!`;
    L[`w_${k}`] = `${word}.`;
  }
  const NUM: Record<number, string> = { 1: "אַחַת", 2: "שְׁתַּיִם", 3: "שָׁלוֹשׁ", 4: "אַרְבַּע", 5: "חָמֵשׁ", 6: "שֵׁשׁ", 7: "שֶׁבַע", 8: "שְׁמוֹנֶה", 9: "תֵּשַׁע", 10: "עֶשֶׂר" };
  for (let k = 1; k <= 10; k++) {
    L[`n${k}_intro`] = `בּוֹא נְצַיֵּר אֶת הַמִּסְפָּר ${NUM[k]}! מַתְחִילִים מֵהַנְּקֻדָּה הַיְּרֻקָּה.`;
    L[`n${k}_again`] = `עוֹד פַּעַם ${NUM[k]}!`;
    L[`n${k}_say`] = `${NUM[k]}!`;
    L[`n${k}_there_are`] = `יֵשׁ ${NUM[k]}!`;
    L[`n${k}_group`] = `אֵיפֹה יֵשׁ ${NUM[k]}?`;
  }
  for (let a = 1; a < 10; a++) for (let b = 1; a + b <= 10; b++) {
    L[`p_${a}_${b}`] = `${NUM[a]} וְעוֹד ${NUM[b]}, כַּמָּה זֶה בְּיַחַד?`;
    L[`p_${a}_${b}_ans`] = `${NUM[a]} וְעוֹד ${NUM[b]} זֶה ${NUM[a + b]}!`;
  }
  L.en_your_turn = "עַכְשָׁיו אַתָּה! תַּגִּיד בְּאַנְגְּלִית!";
  const EN: [string, string, string, boolean?][] = [
    ["dog", "כֶּלֶב", "Where is the dog?"], ["cat", "חָתוּל", "Where is the cat?"],
    ["apple", "תַּפּוּחַ", "Where is the apple?"], ["ball", "כַּדּוּר", "Where is the ball?"],
    ["sun", "שֶׁמֶשׁ", "Where is the sun?", true], ["car", "מְכוֹנִית", "Where is the car?", true],
    ["fish", "דָּג", "Where is the fish?"], ["bird", "צִפּוֹר", "Where is the bird?", true],
    ["banana", "בָּנָנָה", "Where is the banana?", true], ["red", "אָדֹם", "Where is red?"],
    ["blue", "כָּחֹל", "Where is blue?"], ["yellow", "צָהֹב", "Where is yellow?"],
  ];
  for (const [w, he, where, f] of EN) {
    L[`en_${w}_teach`] = `${f ? "זֹאת" : "זֶה"} ${he}. בְּאַנְגְּלִית אוֹמְרִים: ${w}!`;
    L[`en_${w}`] = `${w}!`;
    L[`en_${w}_where`] = where;
  }
  L.shop_hi = "בָּרוּךְ הַבָּא לַחֲנוּת שֶׁל הַגִּבּוֹרִים! מָה נִקְנֶה הַיּוֹם?";
  L.buy_ok = "יֵשׁ! זֶה שֶׁלְּךָ!";
  L.buy_no = "עוֹד אֵין מַסְפִּיק בְּרָקִים. בּוֹא נְשַׂחֵק וְנַרְוִיחַ עוֹד!";
  L.wear_on = "לוֹבְשִׁים!";
  L.wear_off = "מוֹרִידִים.";
  const GEAR: [string, string, string][] = [
    ["cape", "גְּלִימַת גִּבּוֹר", "שְׁלוֹשִׁים"], ["mask", "מַסֵּכַת גִּבּוֹר", "אַרְבָּעִים"],
    ["goggles", "מִשְׁקְפֵי מְהִירוּת", "חֲמִשִּׁים"], ["shoes", "נַעֲלֵי טוּרְבּוֹ", "שִׁשִּׁים"],
    ["sparks", "נִיצוֹצוֹת בָּרָק", "שִׁבְעִים"], ["wings", "כַּנְפֵי בָּרָק", "מֵאָה"], ["crown", "כֶּתֶר שֶׁל מֶלֶךְ", "מֵאָה וְעֶשְׂרִים"],
  ];
  for (const [id, name, price] of GEAR) L[`item_${id}`] = `${name}! ${price} בְּרָקִים. לִקְנוֹת? תִּלְחַץ עוֹד פַּעַם!`;
}

// Lines new in this version (generated by scripts/voice.ts).
function newLines(L: Record<string, string>) {
  const n = CHILD_NAME;
  for (const g of LETTERS) {
    const k = lk(g.ch);
    L[`${k}_say`] = `${g.name}!`;
    L[`${k}_sound`] = `הָאוֹת ${g.name} אוֹמֶרֶת: ${g.sound}... ${g.sound}!`;
    L[`${k}_today`] = `הָאוֹת שֶׁל הַיּוֹם: ${g.name}! אֵיזֶה מִשְׂחָק נְשַׂחֵק?`;
    L[`${k}_sound_q`] = `אֵיזוֹ אוֹת אוֹמֶרֶת: ${g.sound}?`;
    g.words.forEach((w, i) => {
      if (i === 0) return; // index 0 uses the recorded `${k}_like` and `w_${k}`
      L[`${k}_like_${i}`] = `${g.name}, כְּמוֹ ${w.w}!`;
      L[`w_${k}_${i}`] = `${w.w}.`;
    });
  }
  const LEVEL_WORDS = ["", "אַחַת", "שְׁתַּיִם", "שָׁלוֹשׁ", "אַרְבַּע", "חָמֵשׁ", "שֵׁשׁ", "שֶׁבַע", "שְׁמוֹנֶה", "תֵּשַׁע", "עֶשֶׂר",
    "אַחַת עֶשְׂרֵה", "שְׁתֵּים עֶשְׂרֵה", "שְׁלוֹשׁ עֶשְׂרֵה", "אַרְבַּע עֶשְׂרֵה", "חֲמֵשׁ עֶשְׂרֵה"];
  const lockLevels = new Set([2, 3, 4, 5, 6, 7, 8, 9, 10, ...SHOP.flatMap((i) => (i.lock && "level" in i.lock ? [i.lock.level] : []))]);
  for (const lv of lockLevels) L[`locked_level_${lv}`] = `נָעוּל! זֶה נִפְתָּח כְּשֶׁהַגִּבּוֹר מַגִּיעַ לְרָמָה ${LEVEL_WORDS[lv]}. אוֹסְפִים כּוֹכָבִים וְעוֹלִים רָמָה!`;
  for (const h of Object.values(HEROES)) {
    const he = h.female;
    L[`hello_${h.id}`] = `הַיי ${n}! ${he ? "זֹאת" : "זֶה"} ${h.name}. בּוֹא נִתְאַמֵּן בְּיַחַד!`;
    L[`hero_${h.id}`] = `${h.name}! ${he ? "הִיא" : "הוּא"} ${h.power}. לִבְחֹר ${he ? "בָּהּ" : "בּוֹ"}? תִּגַּע עוֹד פַּעַם!`;
  }
  // The level star in the shop says the hero's level.
  for (let lv = 1; lv <= 15; lv++) L[`hero_level_${lv}`] = `הַגִּבּוֹר בְּרָמָה ${LEVEL_WORDS[lv]}!`;
  for (const c of SHOP_CATEGORIES) L[`shop_tab_${c.id}`] = `${c.name}!`;
  L.shop_heroes = "הַגִּבּוֹרִים!";
  for (const item of SHOP) {
    if (item.kind === "hero") {
      const id = item.id.slice(5);
      const h = HEROES[id as keyof typeof HEROES];
      if (item.price > 0)
        L[`herobuy_${id}`] = `${h.name}! ${h.female ? "הִיא" : "הוּא"} ${h.power}. ${priceWord(item.price)} בְּרָקִים. לִקְנוֹת? תִּגַּע עוֹד פַּעַם!`;
    } else {
      L[`shop_${item.id}`] = `${item.name}! ${priceWord(item.price)} בְּרָקִים. לִקְנוֹת? תִּגַּע עוֹד פַּעַם!`;
    }
  }
  Object.assign(L, {
    grip: "בּוֹא נַחֲזִיק אֶת הָעֵט יָפֶה: שְׁתֵּי אֶצְבָּעוֹת מִלְמַעְלָה, וְאֶצְבַּע אַחַת מִלְּמַטָּה.",
    city_hi: `${n}, לְאָן הוֹלְכִים?`,
    place_letters: "מִגְדַּל הָאוֹתִיּוֹת! תִּגַּע עוֹד פַּעַם כְּדֵי לְהִכָּנֵס.",
    place_shop: "הַחֲנוּת שֶׁל הַגִּבּוֹרִים! תִּגַּע עוֹד פַּעַם כְּדֵי לְהִכָּנֵס.",
    place_album: "אַלְבּוֹם הַמַּדְבֵּקוֹת! תִּגַּע עוֹד פַּעַם כְּדֵי לְהִכָּנֵס.",
    game_write: "לִכְתֹּב אֶת הָאוֹת! תִּגַּע עוֹד פַּעַם.",
    game_catch: "לִתְפֹּס אֶת הָאוֹת! תִּגַּע עוֹד פַּעַם.",
    game_picture: "לִמְצֹא תְּמוּנָה! תִּגַּע עוֹד פַּעַם.",
    game_memory: "מִשְׂחַק זִכָּרוֹן! תִּגַּע עוֹד פַּעַם.",
    game_puzzle: "לִבְנוֹת אֶת הָאוֹת! תִּגַּע עוֹד פַּעַם.",
    game_sounds: "לוּחַ צְלִילִים! תִּגַּע עוֹד פַּעַם.",
    game_drag: "לִגְרֹר תְּמוּנוֹת! תִּגַּע עוֹד פַּעַם.",
    puzzle_go: "בּוֹא נִבְנֶה אֶת הָאוֹת! תִּגְרֹר כָּל חֵלֶק לַמָּקוֹם שֶׁלּוֹ.",
    sounds_go: "תִּגַּע בְּכָל הַתְּמוּנוֹת, וְתִשְׁמַע אֵיךְ הֵן מַתְחִילוֹת!",
    sounds_find: "עַכְשָׁיו תִּמְצָא אֶת:",
    drag_go: "תִּגְרֹר אֶת הַתְּמוּנָה לָאוֹת שֶׁלָּהּ!",
    home: "הַבַּיְתָה!",
    golden: "מְשִׂימַת זָהָב! בְּרָקִים כְּפוּלִים!",
    golden_done: "וָאוּ! עָשִׂיתָ מְשִׂימַת זָהָב! קִבַּלְתָּ מַדְבֵּקָה מְיֻחֶדֶת!",
    together: "בּוֹא נַעֲשֶׂה אֶת זֶה בְּיַחַד.",
    mirror_hint: "כִּמְעַט! הָאוֹת מִסְתַּכֶּלֶת לַצַּד הַשֵּׁנִי. תִּסְתַּכֵּל עַל הַחֵץ.",
    direction_hint: "יָפֶה! בַּפַּעַם הַבָּאָה מַתְחִילִים מֵהַנְּקֻדָּה הַיְּרֻקָּה.",
    use_pen: "כּוֹתְבִים עִם הָעֵט!",
    memory_go: "תִּמְצָא זוּגוֹת: אוֹת וּתְמוּנָה!",
    level_up: "יֵשׁ! הַגִּבּוֹר עָלָה רָמָה!",
    level_near: "עוֹד קְצָת, וְהַגִּבּוֹר עוֹלֶה רָמָה!",
    level_glow: "וָאוּ! תִּרְאֶה אֵיךְ הַגִּבּוֹר זוֹהֵר!",
    last_mission: "עוֹד מְשִׂימָה אַחַת, וְאָז נָנוּחַ.",
    today_learned: "הַיּוֹם תִּרְגַּלְתָּ אֶת הָאוֹתִיּוֹת:",
    session_bonus: "וְעַל זֶה שֶׁסִּיַּמְתָּ, עוֹד כּוֹכָבִים לַגִּבּוֹר!",
    shop_or_bye: "רוֹצֶה לָלֶכֶת לַחֲנוּת, אוֹ לְהַגִּיד לְהִתְרָאוֹת?",
    album_hi: "הַמַּדְבֵּקוֹת שֶׁלְּךָ! תִּגַּע בְּמַדְבֵּקָה.",
    wardrobe_hi: "מָה הַגִּבּוֹר יִלְבַּשׁ הַיּוֹם?",
    locked_level: "זֶה נִפְתָּח כְּשֶׁהַגִּבּוֹר עוֹלֶה רָמָה. בּוֹא נְשַׂחֵק!",
    hero_pick: "אֵיזֶה גִּבּוֹר מְשַׂחֵק הַיּוֹם?",
    back: "אֲחוֹרָה!",
    erase: "מוֹחֲקִים, וּמְנַסִּים שׁוּב!",
    locked_letters: "זֶה נִפְתָּח כְּשֶׁתֵּדַע עוֹד הַרְבֵּה אוֹתִיּוֹת!",
    sticker_golden: "מַדְבֵּקַת זָהָב!",
    sticker_locked: "אֶת הַמַּדְבֵּקָה הַזֹּאת עוֹד נַרְוִיחַ!",
    game_quiz: "בֹּחַן אוֹתִיּוֹת! תִּגַּע עוֹד פַּעַם.",
    quiz_pick: "עַל אֵיזוֹ אוֹת עוֹשִׂים בֹּחַן?",
    quiz_locked: "אֶת הָאוֹת הַזֹּאת עוֹד לֹא לָמַדְנוּ. קֹדֶם מְשַׂחֲקִים אִתָּהּ בְּמִגְדַּל הָאוֹתִיּוֹת!",
    quiz_done: "עַל הָאוֹת הַזֹּאת כְּבָר עָבַרְתָּ בֹּחַן! אֶפְשָׁר לַעֲשׂוֹת שׁוּב. תִּגַּע עוֹד פַּעַם.",
    quiz_letter: "לַעֲשׂוֹת בֹּחַן עַל הָאוֹת הַזֹּאת? תִּגַּע עוֹד פַּעַם.",
    quiz_start: "בֹּחַן! שְׁמוֹנָה שְׁלַבִּים, וּבְכָל שָׁלָב מִשְׂחָק אַחֵר. יָאללָה!",
    quiz_stage_1: "שָׁלָב אֶחָד: תַּקְשִׁיב לַשֵּׁם, וְתִמְצָא אֶת הָאוֹת!",
    quiz_stage_2: "שָׁלָב שְׁנַיִם: תַּקְשִׁיב לַצְּלִיל, וְתִמְצָא אֶת הָאוֹת!",
    quiz_stage_3: "שָׁלָב שָׁלוֹשׁ: בְּאֵיזוֹ אוֹת מַתְחִילָה הַתְּמוּנָה?",
    quiz_stage_4: "שָׁלָב אַרְבַּע: תִּמְצָא אֶת הַתְּמוּנָה!",
    quiz_stage_5: "שָׁלָב חָמֵשׁ: תּוֹפְסִים בּוּעוֹת!",
    quiz_stage_6: "שָׁלָב שֵׁשׁ: מוֹצְאִים אֶת כָּל הָאוֹתִיּוֹת!",
    quiz_stage_7: "שָׁלָב שֶׁבַע: מִשְׂחַק זִכָּרוֹן!",
    quiz_stage_8: "שָׁלָב אַחֲרוֹן: כּוֹתְבִים אֶת הָאוֹת לְבַד, בְּלִי עֶזְרָה!",
    quiz_stage_connect: "שָׁלָב שֶׁבַע: מוֹתְחִים קַו מֵהָאוֹת לַתְּמוּנוֹת!",
    connect_go: "תִּמְתַּח קַו מֵהָאוֹת לְכָל תְּמוּנָה שֶׁמַּתְחִילָה בָּאוֹת",
    pic_letter_q: "בְּאֵיזוֹ אוֹת זֶה מַתְחִיל?",
    find_all: "תִּגַּע בְּכָל הָאוֹתִיּוֹת:",
    quiz_pass: "עָבַרְתָּ אֶת הַבֹּחַן! אַתָּה מַכִּיר אֶת הָאוֹת! קִבַּלְתָּ מַדְבֵּקַת גָּבִיעַ!",
    quiz_retry: "כָּל הַכָּבוֹד שֶׁנִּסִּיתָ! עוֹד קְצָת אִמּוּן, וְנַעֲשֶׂה אֶת הַבֹּחַן שׁוּב.",
    sticker_quiz: "מַדְבֵּקַת גָּבִיעַ! עָבַרְתָּ בֹּחַן עַל הָאוֹת",
  });
}

function build() {
  const L: Record<string, string> = {};
  legacyLines(L);
  newLines(L);
  return L;
}

export const LINES: Record<string, string> = build();

/** Keys of lines written for this version, i.e. not part of the mvp-v1 recordings. */
export const NEW_LINE_KEYS: string[] = (() => {
  const L: Record<string, string> = {};
  newLines(L);
  return Object.keys(L);
})();
