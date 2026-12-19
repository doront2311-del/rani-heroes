// Every voice line the game can play, by key. audio/manifest.json maps each key to its
// text and mp3 file. Game code builds keys only through the helpers below, so the
// voice test (tests/voice.test.ts) covers everything the game can ask for.
// Lines that already existed in mvp-v1 keep their key and recorded text.
import { EN_CATEGORIES, EN_WORDS } from "./english.ts";
import { HEROES } from "./heroes.ts";
import { LETTERS, letterKey } from "./letters.ts";
import { NUMBERS } from "./numbers.ts";
import { SHOP } from "./shop.ts";

/** The child's name appears only inside voice lines. */
const N = "רָנִי";

export const PLACES = ["letters", "numbers", "english", "track", "shop", "album"] as const;
export type Place = (typeof PLACES)[number];

export const GAMES = [
  "trace", "catch", "picquiz", "puzzle", "board", "drag", "memory",
  "count", "add", "dots", "dice", "where", "track", "maze",
] as const;
export type GameId = (typeof GAMES)[number];

export const PRAISE_COUNT = 6;

/** Key builders used by game code. */
export const V = {
  letterIntro: (ch: string) => `${letterKey(ch)}_intro`,
  letterAgain: (ch: string) => `${letterKey(ch)}_again`,
  letterFind: (ch: string) => `${letterKey(ch)}_find`,
  letterName: (ch: string) => `${letterKey(ch)}_name`,
  letterLikeQ: (ch: string) => `${letterKey(ch)}_like_q`,
  letterSound: (ch: string) => `${letterKey(ch)}_sound`,
  /** "X, like <word i>". Word 0 is the mvp-v1 recording. */
  letterLike: (ch: string, i: number) => (i === 0 ? `${letterKey(ch)}_like` : `${letterKey(ch)}_like${i}`),
  letterPuzzle: (ch: string) => `${letterKey(ch)}_puzzle`,
  numIntro: (n: number) => `n${n}_intro`,
  numAgain: (n: number) => `n${n}_again`,
  numSay: (n: number) => `n${n}_say`,
  numThereAre: (n: number) => `n${n}_there_are`,
  numCatch: (n: number) => `n${n}_catch`,
  plus: (a: number, b: number) => `p_${a}_${b}`,
  plusAns: (a: number, b: number) => `p_${a}_${b}_ans`,
  enTeach: (id: string) => `en_${id}_teach`,
  enWord: (id: string) => `en_${id}`,
  enWhere: (id: string) => `en_${id}_where`,
  enCat: (id: string) => `encat_${id}`,
  heroHello: (id: string) => `hi_${id}`,
  heroInfo: (id: string) => `heroinfo_${id}`,
  shopItem: (id: string) => `shop_${id}`,
  place: (p: Place) => `place_${p}`,
  game: (g: GameId) => `game_${g}`,
  praise: (i: number) => `praise_${i % PRAISE_COUNT}`,
} as const;

/** Builds the full key → text map. */
export function allVoiceLines(): Record<string, string> {
  const L: Record<string, string> = {};

  // ---- kept from mvp-v1 (texts as recorded) ----
  L.try_again = "כִּמְעַט! בּוֹא נְנַסֶּה שׁוּב.";
  L.hint = "תִּסְתַּכֵּל, אֲנִי מַרְאֶה לְךָ אֶת הַדֶּרֶךְ.";
  L.your_turn = "עַכְשָׁיו אַתָּה!";
  [
    `וָאוּ ${N}, זֶה הָיָה מָהִיר כְּמוֹ בָּרָק!`,
    `כׇּל הַכָּבוֹד ${N}!`,
    "מְעֻלֶּה! אַתָּה גִּבּוֹר אֲמִתִּי!",
    "יֵשׁ! עוֹד בָּרָק בִּשְׁבִילְךָ!",
    "אֵיזֶה יוֹפִי! מַמְשִׁיכִים!",
    "בּוּם! הִצְלַחְתָּ!",
  ].forEach((t, i) => (L[`praise_${i}`] = t));
  L.task_done_star = "וָאוּ! עָשִׂיתָ אֶת זֶה לְבַד! קִבַּלְתָּ כּוֹכָב וְהַרְבֵּה בְּרָקִים!";
  L.task_done = "כׇּל הַכָּבוֹד! הִרְוַחְתָּ עוֹד בְּרָקִים!";
  L.session_end = `${N}, אַתָּה גִּבּוֹר-עַל! נִתְרָאֶה מָחָר!`;
  L.shop_hi = "בָּרוּךְ הַבָּא לַחֲנוּת שֶׁל הַגִּבּוֹרִים! מָה נִקְנֶה הַיּוֹם?";
  L.buy_ok = "יֵשׁ! זֶה שֶׁלְּךָ!";
  L.buy_no = "עוֹד אֵין מַסְפִּיק בְּרָקִים. בּוֹא נְשַׂחֵק וְנַרְוִיחַ עוֹד!";
  L.wear_on = "לוֹבְשִׁים!";
  L.wear_off = "מוֹרִידִים.";

  for (const g of Object.values(LETTERS)) {
    const ch = g.char;
    const k = letterKey(ch);
    L[`${k}_intro`] = `בּוֹא נְצַיֵּר אֶת הָאוֹת ${g.name}! ${g.name}, כְּמוֹ ${g.words[0].say}. מַתְחִילִים מֵהַנְּקֻדָּה הַיְּרֻקָּה.`;
    L[`${k}_again`] = `עוֹד פַּעַם ${g.name}!`;
    L[`${k}_find`] = `אֵיפֹה הָאוֹת ${g.name}?`;
    L[`${k}_name`] = `זֹאת ${g.name}.`;
    L[`${k}_like_q`] = `הָאוֹת ${g.name}. ${g.name}, כְּמוֹ מָה? תִּמְצָא אֶת הַתְּמוּנָה!`;
    L[`${k}_like`] = `${g.name}, כְּמוֹ ${g.words[0].say}!`;
    // ---- new ----
    L[`${k}_sound`] = `${g.name} עוֹשָׂה: ${g.sound}, ${g.sound}, ${g.sound}!`;
    g.words.slice(1).forEach((wd, i) => (L[`${k}_like${i + 1}`] = `${g.name}, כְּמוֹ ${wd.say}!`));
    L[`${k}_puzzle`] = `בּוֹא נִבְנֶה אֶת הָאוֹת ${g.name}!`;
  }

  for (const d of Object.values(NUMBERS)) {
    const n = d.n;
    L[`n${n}_intro`] = `בּוֹא נְצַיֵּר אֶת הַמִּסְפָּר ${d.name}! מַתְחִילִים מֵהַנְּקֻדָּה הַיְּרֻקָּה.`;
    L[`n${n}_again`] = `עוֹד פַּעַם ${d.name}!`;
    L[`n${n}_say`] = `${d.name}!`;
    L[`n${n}_there_are`] = `יֵשׁ ${d.name}!`;
    L[`n${n}_catch`] = `תִּתְפֹּס אֶת הַמִּסְפָּר ${d.name}!`; // new
  }
  for (let a = 1; a <= 9; a++) {
    for (let b = 1; a + b <= 10; b++) {
      L[`p_${a}_${b}`] = `${NUMBERS[a].name} וְעוֹד ${NUMBERS[b].name}, כַּמָּה זֶה בְּיַחַד?`;
      L[`p_${a}_${b}_ans`] = `${NUMBERS[a].name} וְעוֹד ${NUMBERS[b].name} זֶה ${NUMBERS[a + b].name}!`;
    }
  }

  const colors = new Set(EN_CATEGORIES.find((c) => c.id === "colors")!.words.map((w) => w.id));
  for (const w of EN_WORDS) {
    L[`en_${w.id}_teach`] = `${w.fem ? "זֹאת" : "זֶה"} ${w.he}. בְּאַנְגְּלִית אוֹמְרִים: ${w.id}!`;
    L[`en_${w.id}`] = `${w.id}!`;
    L[`en_${w.id}_where`] = colors.has(w.id) ? `Where is ${w.id}?` : `Where is the ${w.id}?`;
  }
  for (const c of EN_CATEGORIES) L[`encat_${c.id}`] = `${c.name}! בּוֹא נִלְמַד מִלִּים בְּאַנְגְּלִית.`;

  // ---- new: heroes ----
  for (const h of HEROES) {
    const ze = h.fem ? "זֹאת" : "זֶה";
    L[`hi_${h.id}`] = `הַיי ${N}! ${ze} ${h.name}. בּוֹא נִתְאַמֵּן בְּיַחַד!`;
    L[`heroinfo_${h.id}`] = `${ze} ${h.name}! ${h.name} ${h.power}.`;
  }
  for (const it of SHOP) {
    L[`shop_${it.id}`] = `${it.name}! ${it.priceWord} בְּרָקִים. לִקְנוֹת? תִּגַּע עוֹד פַּעַם!`;
  }
  L.locked = "זֶה עוֹד נָעוּל. עוֹד קְצָת מִשְׂחָקִים וְזֶה יִפָּתַח!";

  // ---- new: city, navigation, session ----
  L.grip = "רֶגַע לִפְנֵי שֶׁמַּתְחִילִים: מַחְזִיקִים אֶת הָעֵט עִם שְׁתֵּי אֶצְבָּעוֹת וְאֲגוּדָל, כְּמוֹ גִּבּוֹר!";
  L.place_letters = "מִגְדַּל הָאוֹתִיּוֹת!";
  L.place_numbers = "גֶּשֶׁר הַמִּסְפָּרִים!";
  L.place_english = "שְׂדֵה הַתְּעוּפָה שֶׁל אַנְגְּלִית!";
  L.place_track = "מַסְלוּל הַמְּהִירוּת!";
  L.place_shop = "הַחֲנוּת!";
  L.place_album = "אַלְבּוֹם הַמַּדְבֵּקוֹת!";
  L.home = "חוֹזְרִים הַבַּיְתָה!";
  L.today = "הִנֵּה מָה שֶׁנִּלְמַד עַכְשָׁיו!";
  L.pick_game = "בְּמָה נְשַׂחֵק?";
  L.golden = "מְשִׂימַת זָהָב! בְּרָקִים כְּפוּלִים!";
  L.together = "בּוֹא נַעֲשֶׂה אֶת זֶה בְּיַחַד.";
  L.mirror = "כִּמְעַט! זֶה מִסְתַּכֵּל לַצַּד הַשֵּׁנִי. בּוֹא נְנַסֶּה שׁוּב.";
  L.follow_arrow = "בּוֹא נֵלֵךְ לְפִי הַחֵץ.";
  L.last_mission = "עוֹד מְשִׂימָה אַחַת, וְאָז נָנוּחַ!";
  L.summary = `${N}, הַיּוֹם לָמַדְתָּ הַמּוֹן! תִּרְאֶה מָה הִשַּׂגְתָּ!`;
  L.level_up = "עָלִיתָ רָמָה! הַגִּבּוֹר שֶׁלְּךָ הִתְחַזֵּק!";
  L.level_near = "עוֹד קְצָת וְהַגִּבּוֹר עוֹלֶה רָמָה!";
  L.new_look = "וָאוּ! תִּרְאֶה אֵיךְ הַגִּבּוֹר זוֹהֵר עַכְשָׁיו!";
  L.sticker = "קִבַּלְתָּ מַדְבֵּקָה חֲדָשָׁה!";

  // ---- new: game names and instructions ----
  L.game_trace = "בּוֹא נִכְתֹּב!";
  L.game_catch = "תִּתְפֹּס בְּרִיצָה!";
  L.game_picquiz = "אֵיזוֹ תְּמוּנָה?";
  L.game_puzzle = "פָּאזֶל!";
  L.game_board = "לוּחַ צְלִילִים!";
  L.game_drag = "תִּגְרֹר וְתַתְאִים!";
  L.game_memory = "מִשְׂחַק זִכָּרוֹן!";
  L.game_count = "כַּמָּה יֵשׁ?";
  L.game_add = "חִבּוּר!";
  L.game_dots = "חִבּוּר נְקֻדּוֹת!";
  L.game_dice = "מֵרוֹץ קֻבִּיָּה!";
  L.game_where = "אֵיפֹה זֶה?";
  L.game_track = "מַסְלוּל!";
  L.game_maze = "מָבוֹךְ!";
  L.catch_hint = "תִּגַּע בַּדָּבָר הַנָּכוֹן לִפְנֵי שֶׁהוּא בּוֹרֵחַ!";
  L.board_hint = "תִּגַּע בַּתְּמוּנוֹת וְתִשְׁמַע!";
  L.drag_hint = "תִּגְרֹר כׇּל תְּמוּנָה לָאוֹת שֶׁלָּהּ!";
  L.memory_hint = "תִּמְצָא זוּגוֹת! תִּגַּע בִּשְׁנֵי קְלָפִים.";
  L.count_q = "כַּמָּה יֵשׁ? תִּסְפֹּר וְתִבְחַר אֶת הַמִּסְפָּר.";
  L.dots_hint = "תְּחַבֵּר אֶת הַנְּקֻדּוֹת לְפִי הַסֵּדֶר, מֵאַחַת עַד עֶשֶׂר!";
  L.dice_roll = "תִּזְרֹק אֶת הַקֻּבִּיָּה!";
  L.dice_move = "עַכְשָׁיו תָּזִיז אֶת הַגִּבּוֹר!";
  L.track_go = "תַּעֲזֹר לַגִּבּוֹר לָרוּץ עַל הַמַּסְלוּל!";
  L.maze_go = "תִּמְצָא אֶת הַדֶּרֶךְ הַחוּצָה!";
  L.dots_shape_go = "תְּחַבֵּר אֶת הַנְּקֻדּוֹת וְתִרְאֶה מָה יוֹצֵא!";

  return L;
}
