// Content config: letters, numbers, learning order.
// Coordinates are in a 100x100 box (x right, y down). Each stroke is a polyline, drawn in order.

export const LETTERS = {
  'א': { name: 'אָלֶף', word: 'אַרְיֵה', strokes: [[[25,15],[75,85]], [[75,15],[72,32],[58,46]], [[40,55],[30,85]]] },
  'ב': { name: 'בֵּית', word: 'בַּלּוֹן', strokes: [[[25,20],[72,20],[72,80]], [[82,80],[20,80]]] },
  'ג': { name: 'גִּימֶל', word: 'גָּמָל', strokes: [[[40,18],[62,18],[62,85]], [[62,58],[40,85]]] },
  'ד': { name: 'דָּלֶת', word: 'דָּג', strokes: [[[20,20],[70,20],[70,85]]] },
  'ה': { name: 'הֵא', word: 'הַר', strokes: [[[22,20],[75,20],[75,85]], [[32,45],[32,85]]] },
  'ו': { name: 'וָו', word: 'וֶרֶד', strokes: [[[42,15],[52,15],[52,85]]] },
  'ז': { name: 'זַיִן', word: 'זֶבְּרָה', strokes: [[[30,18],[70,18]], [[50,18],[50,85]]] },
  'ח': { name: 'חֵית', word: 'חָתוּל', strokes: [[[22,20],[75,20],[75,85]], [[28,20],[28,85]]] },
  'ט': { name: 'טֵית', word: 'טָוָס', strokes: [[[48,42],[30,22],[25,32],[25,85],[75,85],[75,20]]] },
  'י': { name: 'יוּד', word: 'יָד', strokes: [[[42,22],[56,22],[56,50]]] },
  'כ': { name: 'כַּף', word: 'כַּדּוּר', strokes: [[[25,20],[68,20],[76,30],[76,75],[68,85],[25,85]]] },
  'ל': { name: 'לָמֶד', word: 'לִימוֹן', strokes: [[[25,8],[25,35],[75,35],[75,55],[48,85]]] },
  'מ': { name: 'מֵם', word: 'מַיִם', strokes: [[[25,20],[32,34],[52,20],[75,20],[75,85],[45,85]], [[32,34],[26,85]]] },
  'נ': { name: 'נוּן', word: 'נָחָשׁ', strokes: [[[45,20],[60,20],[60,85],[30,85]]] },
  'ס': { name: 'סָמֶךְ', word: 'סוּס', strokes: [[[25,20],[70,20],[80,32],[80,72],[68,85],[34,85],[20,72],[20,32],[25,20]]] },
  'ע': { name: 'עַיִן', word: 'עֵץ', strokes: [[[30,20],[54,62]], [[75,20],[62,68],[28,85]]] },
  'פ': { name: 'פֵּא', word: 'פִּיל', strokes: [[[25,20],[68,20],[76,30],[76,75],[68,85],[25,85]], [[30,20],[30,46],[50,46]]] },
  'צ': { name: 'צָדִי', word: 'צָב', strokes: [[[28,20],[60,76]], [[76,20],[72,42],[52,54]], [[20,85],[78,85]]] },
  'ק': { name: 'קוּף', word: 'קוֹף', strokes: [[[22,20],[75,20],[75,70]], [[30,40],[30,98]]] },
  'ר': { name: 'רֵישׁ', word: 'רַכֶּבֶת', strokes: [[[22,20],[68,20],[75,28],[75,85]]] },
  'ש': { name: 'שִׁין', word: 'שֶׁמֶשׁ', strokes: [[[78,20],[74,85],[28,85],[24,20]], [[51,22],[51,68]]] },
  'ת': { name: 'תָּו', word: 'תַּפּוּחַ', strokes: [[[22,20],[75,20],[75,85]], [[33,20],[33,80],[22,86]]] },
};

const zero = (cx, cy, rx, ry) => {
  const pts = [];
  for (let i = 0; i <= 24; i++) {
    const a = -Math.PI / 2 - (i / 24) * Math.PI * 2;
    pts.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
  }
  return pts;
};

export const NUMBERS = {
  1: { name: 'אַחַת', strokes: [[[40,30],[56,14],[56,86]]] },
  2: { name: 'שְׁתַּיִם', strokes: [[[28,30],[36,18],[50,14],[64,18],[72,30],[68,46],[28,86],[76,86]]] },
  3: { name: 'שָׁלוֹשׁ', strokes: [[[28,22],[50,14],[70,22],[70,38],[50,49],[70,60],[72,76],[50,87],[28,80]]] },
  4: { name: 'אַרְבַּע', strokes: [[[54,14],[24,62],[78,62]], [[62,14],[62,88]]] },
  5: { name: 'חָמֵשׁ', strokes: [[[33,15],[29,45],[50,39],[70,50],[72,70],[55,87],[28,80]], [[33,15],[72,15]]] },
  6: { name: 'שֵׁשׁ', strokes: [[[66,15],[42,28],[28,58],[34,82],[54,87],[70,72],[66,55],[46,51],[30,62]]] },
  7: { name: 'שֶׁבַע', strokes: [[[26,15],[74,15],[42,88]]] },
  8: { name: 'שְׁמוֹנֶה', strokes: [[[66,22],[50,13],[32,22],[35,40],[65,58],[70,76],[50,88],[30,76],[35,58],[65,40],[68,22]]] },
  9: { name: 'תֵּשַׁע', strokes: [[[68,30],[55,15],[35,19],[29,34],[40,48],[60,45],[68,30],[68,88]]] },
  10: { name: 'עֶשֶׂר', strokes: [[[18,30],[30,14],[30,86]], zero(66, 50, 18, 36)] },
};

// Order: simple strokes first, letters of רני early.
export const LETTER_ORDER = ['ו','ר','נ','י','ד','ה','ז','ח','ת','ג','ב','כ','פ','ל','ט','מ','ס','ע','צ','ק','א','ש'];
export const NUMBER_ORDER = [1,2,3,4,5,6,7,8,9,10];

export const CHILD_NAME = 'רָנִי';

export const ECONOMY = { taskCoins: 10, starBonus: 5, newItemBonus: 20, reps: 5 };

export const HEROES = {
  zik:   { name: 'זִיק',   power: 'מְהִירוּת עַל', suit: '#1f6bff', boot: '#e8243c', belt: '#ffd23f', emblem: '#ffd23f', hair: '#1a3aa8' },
  barkan:{ name: 'בָּרְקָן', power: 'חַשְׁמַל וּבְרָקִים', suit: '#e8243c', boot: '#ffd23f', belt: '#ffd23f', emblem: '#e8243c', hair: '#7a2b10' },
  turbo: { name: 'טוּרְבּוֹ', power: 'רוּחַ סְעָרָה', suit: '#19b36b', boot: '#ffd23f', belt: '#10183a', emblem: '#19b36b', hair: '#0b5d3b', price: 150, priceWord: 'מֵאָה וַחֲמִשִּׁים' },
  shavit:{ name: 'שָׁבִיט', power: 'אוֹר כּוֹכָבִים', suit: '#8a3ffc', boot: '#7df9ff', belt: '#ffd23f', emblem: '#7df9ff', hair: '#3b1a6e', price: 150, priceWord: 'מֵאָה וַחֲמִשִּׁים' },
};
export const START_HEROES = ['zik', 'barkan'];

// Shop gear: layered onto any hero (see hero.js). Prices in bolts.
export const GEAR = [
  { id: 'cape',    name: 'גְּלִימַת גִּבּוֹר',   price: 30,  priceWord: 'שְׁלוֹשִׁים' },
  { id: 'mask',    name: 'מַסֵּכַת גִּבּוֹר',    price: 40,  priceWord: 'אַרְבָּעִים' },
  { id: 'goggles', name: 'מִשְׁקְפֵי מְהִירוּת', price: 50,  priceWord: 'חֲמִשִּׁים' },
  { id: 'shoes',   name: 'נַעֲלֵי טוּרְבּוֹ',    price: 60,  priceWord: 'שִׁשִּׁים' },
  { id: 'sparks',  name: 'נִיצוֹצוֹת בָּרָק',    price: 70,  priceWord: 'שִׁבְעִים' },
  { id: 'wings',   name: 'כַּנְפֵי בָּרָק',      price: 100, priceWord: 'מֵאָה' },
  { id: 'crown',   name: 'כֶּתֶר שֶׁל מֶלֶךְ',   price: 120, priceWord: 'מֵאָה וְעֶשְׂרִים' },
];

// A picture (emoji) for each letter's word, for "letter like what?".
export const LETTER_PICS = { 'א':'🦁','ב':'🎈','ג':'🐫','ד':'🐟','ה':'⛰️','ו':'🌹','ז':'🦓','ח':'🐱','ט':'🦚','י':'✋','כ':'⚽','ל':'🍋','מ':'💧','נ':'🐍','ס':'🐴','ע':'🌳','פ':'🐘','צ':'🐢','ק':'🐒','ר':'🚂','ש':'☀️','ת':'🍎' };

// English: hear and say words. he = Hebrew word, where = the English question.
export const EN_WORDS = [
  { w: 'dog',    pic: '🐶', he: 'כֶּלֶב',   where: 'Where is the dog?' },
  { w: 'cat',    pic: '🐱', he: 'חָתוּל',   where: 'Where is the cat?' },
  { w: 'apple',  pic: '🍎', he: 'תַּפּוּחַ', where: 'Where is the apple?' },
  { w: 'ball',   pic: '⚽', he: 'כַּדּוּר',  where: 'Where is the ball?' },
  { w: 'sun', f: 1,    pic: '☀️', he: 'שֶׁמֶשׁ',  where: 'Where is the sun?' },
  { w: 'car', f: 1,    pic: '🚗', he: 'מְכוֹנִית', where: 'Where is the car?' },
  { w: 'fish',   pic: '🐟', he: 'דָּג',     where: 'Where is the fish?' },
  { w: 'bird', f: 1,   pic: '🐦', he: 'צִפּוֹר',  where: 'Where is the bird?' },
  { w: 'banana', f: 1, pic: '🍌', he: 'בָּנָנָה', where: 'Where is the banana?' },
  { w: 'red',    pic: '🔴', he: 'אָדֹם',    where: 'Where is red?' },
  { w: 'blue',   pic: '🔵', he: 'כָּחֹל',   where: 'Where is blue?' },
  { w: 'yellow', pic: '🟡', he: 'צָהֹב',    where: 'Where is yellow?' },
];

export const PRAISE = [
  'וָאוּ {n}, זֶה הָיָה מָהִיר כְּמוֹ בָּרָק!',
  'כׇּל הַכָּבוֹד {n}!',
  'מְעֻלֶּה! אַתָּה גִּבּוֹר אֲמִתִּי!',
  'יֵשׁ! עוֹד בָּרָק בִּשְׁבִילְךָ!',
  'אֵיזֶה יוֹפִי! מַמְשִׁיכִים!',
  'בּוּם! הִצְלַחְתָּ!',
];
