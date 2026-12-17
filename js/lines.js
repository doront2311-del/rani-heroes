// Every narration line in the game, by key. audio/<key>.mp3 is generated from this text
// in Doron's cloned voice; the same text is the text-to-speech fallback.
import { LETTERS, NUMBERS, CHILD_NAME, HEROES, PRAISE } from './content.js';

export const lk = l => 'l' + l.charCodeAt(0); // ASCII key for a Hebrew letter

export function buildLines() {
  const L = {};
  const n = CHILD_NAME;
  L.pick_hero = `${n}, אֵיזֶה גִּבּוֹר אַתָּה רוֹצֶה?`;
  for (const [k, h] of Object.entries(HEROES)) {
    L[`hero_${k}`] = `זֶה ${h.name}! הַכֹּחַ שֶׁלּוֹ: ${h.power}. לִבְחֹר בּוֹ? תִּלְחַץ עוֹד פַּעַם!`;
    L[`hello_${k}`] = `הַיי ${n}! זֶה ${h.name}. בּוֹא נִתְאַמֵּן בְּיַחַד!`;
    L[`demo_${k}`] = `תִּרְאֶה אֵיךְ ${h.name} עוֹשֶׂה אֶת זֶה.`;
  }
  L.try_again = 'כִּמְעַט! בּוֹא נְנַסֶּה שׁוּב.';
  L.hint = 'תִּסְתַּכֵּל, אֲנִי מַרְאֶה לְךָ אֶת הַדֶּרֶךְ.';
  L.your_turn = 'עַכְשָׁיו אַתָּה!';
  PRAISE.forEach((p, i) => { L[`praise_${i}`] = p.replace('{n}', n); });
  L.task_done_star = 'וָאוּ! עָשִׂיתָ אֶת זֶה לְבַד! קִבַּלְתָּ כּוֹכָב וְהַרְבֵּה בְּרָקִים!';
  L.task_done = 'כׇּל הַכָּבוֹד! הִרְוַחְתָּ עוֹד בְּרָקִים!';
  L.how_many = 'כַּמָּה בְּרָקִים יֵשׁ? בּוֹא נִסְפֹּר! תִּגַּע בְּכׇל בָּרָק.';
  L.session_end = `${n}, אַתָּה גִּבּוֹר-עַל! נִתְרָאֶה מָחָר!`;
  for (const [ch, g] of Object.entries(LETTERS)) {
    const k = lk(ch);
    L[`${k}_intro`] = `בּוֹא נְצַיֵּר אֶת הָאוֹת ${g.name}! ${g.name}, כְּמוֹ ${g.word}. מַתְחִילִים מֵהַנְּקֻדָּה הַיְּרֻקָּה.`;
    L[`${k}_again`] = `עוֹד פַּעַם ${g.name}!`;
    L[`${k}_find`] = `אֵיפֹה הָאוֹת ${g.name}?`;
    L[`${k}_show`] = `הִנֵּה הָאוֹת ${g.name}! תִּלְחַץ עָלֶיהָ.`;
    L[`${k}_name`] = `זֹאת ${g.name}.`;
  }
  for (const [num, g] of Object.entries(NUMBERS)) {
    L[`n${num}_intro`] = `בּוֹא נְצַיֵּר אֶת הַמִּסְפָּר ${g.name}! מַתְחִילִים מֵהַנְּקֻדָּה הַיְּרֻקָּה.`;
    L[`n${num}_again`] = `עוֹד פַּעַם ${g.name}!`;
    L[`n${num}_say`] = `${g.name}!`;
    L[`n${num}_there_are`] = `יֵשׁ ${g.name}!`;
  }
  return L;
}

export const LINES = buildLines();
