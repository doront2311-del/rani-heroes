import { LETTERS, NUMBERS, LETTER_ORDER, NUMBER_ORDER, CHILD_NAME, ECONOMY, HEROES, PRAISE } from './content.js';
import { say, sfx, stopVoice } from './audio.js';
import { heroSVG, BOLT_SVG } from './hero.js';
import { createTracer } from './trace.js';

const KEY = 'rani-heroes-v1';
const STAR = '<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path d="M12 2l3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21.1l1.4-7L2 9.3l7-.8z" fill="#ffd23f" stroke="#10183a" stroke-width="1.5" stroke-linejoin="round"/></svg>';
const SPEAKER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#fff"/><path d="M16 8a5 5 0 010 8M18.5 5.5a8.5 8.5 0 010 13" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
const SKIP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 5v14M15 12L5 5v14z" fill="#fff" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>';

const app = document.getElementById('app');
const rnd = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
const wait = ms => new Promise(r => setTimeout(r, ms));
const fill = s => s.replace('{n}', CHILD_NAME);

if (new URLSearchParams(location.search).has('reset')) localStorage.removeItem(KEY);

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; }
}
const S = Object.assign({ hero: null, coins: 0, letterIdx: 0, numberIdx: 0, items: {}, log: [] }, load());
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} }
function logEvent(type, data) { S.log.push({ t: Date.now(), type, ...data }); if (S.log.length > 3000) S.log.shift(); save(); }
function itemStat(k) { return (S.items[k] ||= { seen: 0, done: 0, helped: 0, solo: 0 }); }

const hero = () => HEROES[S.hero || 'zik'];
let session = null;

function screen(html) {
  stopVoice();
  app.innerHTML = `<div class="screen">${html}</div>`;
  return app.firstElementChild;
}

function coinsHTML() { return `<div class="coins">${BOLT_SVG}<span id="coinNum">${S.coins}</span></div>`; }

// ---------- Start ----------
function start() {
  const el = screen(`<div class="center">
    <h1>גיבורי הברק</h1>
    <div class="hero-big">${heroSVG(hero(), { face: 'happy', aura: true })}</div>
    <button class="big" id="go">יאללה!</button></div>`);
  el.querySelector('#go').onclick = () => {
    sfx.unlock(); sfx.zap();
    logEvent('session_start', { hero: S.hero });
    if (!S.hero) pickHero(); else greet();
  };
}

function pickHero() {
  const el = screen(`<div class="center">
    <div class="pick">${Object.entries(HEROES).map(([k, h]) =>
      `<button data-k="${k}">${heroSVG(h, { face: 'happy', arm: 'down' })}<span>${h.name}</span></button>`).join('')}</div></div>`);
  say('pick_hero', `${CHILD_NAME}, אֵיזֶה גִּבּוֹר אַתָּה רוֹצֶה?`);
  el.querySelectorAll('[data-k]').forEach(b => b.onclick = async () => {
    const h = HEROES[b.dataset.k];
    if (b.dataset.sel) {
      S.hero = b.dataset.k; save(); sfx.zap(); greet(); return;
    }
    el.querySelectorAll('[data-k]').forEach(x => { x.style.borderColor = 'transparent'; delete x.dataset.sel; });
    b.style.borderColor = '#ffd23f'; b.dataset.sel = 1;
    say(`hero_${b.dataset.k}`, `זֶה ${h.name}! הַכֹּחַ שֶׁלּוֹ: ${h.power}. לִבְחֹר בּוֹ? תִּלְחַץ עוֹד פַּעַם!`);
  });
}

async function greet() {
  session = buildSession();
  showMap();
  await say(`hello_${S.hero}`, `הַיי ${CHILD_NAME}! זֶה ${hero().name}. בּוֹא נִתְאַמֵּן בְּיַחַד!`);
}

// ---------- Session ----------
function pool(order, idx, min = 3) { return order.slice(0, Math.max(min, idx + 1)); }

function buildSession() {
  const L = LETTER_ORDER[S.letterIdx % LETTER_ORDER.length];
  const N = NUMBER_ORDER[S.numberIdx % NUMBER_ORDER.length];
  return {
    i: 0,
    stations: [
      { type: 'trace', kind: 'letter', item: L, label: L },
      { type: 'find', kind: 'letter', item: L, label: '?' },
      { type: 'trace', kind: 'number', item: N, label: String(N) },
      { type: 'count', kind: 'number', item: N, label: '' },
    ].map(s => ({ ...s, done: false, star: false })),
  };
}

const MAP_POS = [[14, 62], [36, 40], [62, 58], [84, 36]]; // [right%, top%]

function showMap() {
  const st = session.stations;
  const el = screen(`<div class="bar">${coinsHTML()}<div class="segs"></div></div>
    <div class="map">
      <svg class="road" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d="M${100 - MAP_POS[0][0]} ${MAP_POS[0][1]} ${MAP_POS.slice(1).map(p => `L${100 - p[0]} ${p[1]}`).join(' ')}" stroke="#10183a" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" style="stroke-width:34px"/>
        <path d="M${100 - MAP_POS[0][0]} ${MAP_POS[0][1]} ${MAP_POS.slice(1).map(p => `L${100 - p[0]} ${p[1]}`).join(' ')}" stroke="#ffd23f" fill="none" stroke-dasharray="1 3" stroke-linecap="round" vector-effect="non-scaling-stroke" style="stroke-width:10px"/>
      </svg>
      ${st.map((s, i) => `<button class="station ${s.done ? 'done' : i === session.i ? 'next' : 'locked'}" data-i="${i}" style="right:${MAP_POS[i][0]}%;top:${MAP_POS[i][1]}%">
        ${s.star ? `<span class="star">${STAR}</span>` : ''}${stationIcon(s)}</button>`).join('')}
      <div class="map-hero" id="mh">${heroSVG(hero(), { face: 'happy', arm: 'down' })}</div>
    </div>`);
  const mh = el.querySelector('#mh');
  const at = Math.min(session.i, 3);
  const from = Math.max(0, at - (session.justMoved ? 1 : 0));
  mh.style.right = MAP_POS[from][0] + '%'; mh.style.top = MAP_POS[from][1] + '%';
  if (from !== at) requestAnimationFrame(() => requestAnimationFrame(() => { mh.style.right = MAP_POS[at][0] + '%'; mh.style.top = MAP_POS[at][1] + '%'; sfx.zap(); }));
  session.justMoved = false;
  el.querySelectorAll('.station').forEach(b => b.onclick = () => {
    const i = +b.dataset.i;
    if (i !== session.i) { sfx.soft(); return; }
    runStation(session.stations[i]);
  });
}

function stationIcon(s) {
  if (s.type === 'count') return `<span style="width:40%;display:block">${BOLT_SVG}</span>`;
  if (s.type === 'find') return '?';
  return s.label;
}

function runStation(s) {
  if (s.type === 'trace') return traceTask(s);
  if (s.type === 'find') return findTask(s);
  if (s.type === 'count') return countTask(s);
}

// ---------- Task shell ----------
function taskShell(s) {
  const el = screen(`<div class="bar">${coinsHTML()}
      <div class="segs">${Array.from({ length: ECONOMY.reps }, () => '<div class="seg"></div>').join('')}</div>
      <button class="icon-btn" id="again" aria-label="שוב">${SPEAKER}</button>
      <button class="icon-btn" id="skip" aria-label="דלג">${SKIP}</button></div>
    <div class="task"><div class="board" id="board"></div><div class="side" id="side"></div></div>`);
  const side = el.querySelector('#side');
  const face = f => { side.innerHTML = heroSVG(hero(), { face: f, arm: f === 'win' ? 'up' : 'down', aura: f === 'win' }); };
  face('think');
  const segs = [...el.querySelectorAll('.seg')];
  return {
    el, board: el.querySelector('#board'), face,
    seg(n) { segs[n] && segs[n].classList.add('on'); },
    onAgain(fn) { el.querySelector('#again').onclick = fn; },
    onSkip(fn) { el.querySelector('#skip').onclick = fn; },
  };
}

// help ladder shared by all tasks: returns a function to call on each miss.
function ladder({ onHint, onDemo }) {
  let misses = 0;
  return {
    get misses() { return misses; },
    reset() { misses = 0; },
    async miss() {
      misses++;
      sfx.soft();
      if (misses === 1) await say('try_again', 'כִּמְעַט! בּוֹא נְנַסֶּה שׁוּב');
      else if (misses === 2) { onHint(); await say('hint', 'תִּסְתַּכֵּל, אֲנִי מַרְאֶה לְךָ אֶת הַדֶּרֶךְ'); }
      else await onDemo();
    },
  };
}

async function repSuccess(t, n, item) {
  sfx.rep(n); t.seg(n); t.face('win');
  const flash = document.createElement('div'); flash.className = 'flash'; t.el.appendChild(flash); setTimeout(() => flash.remove(), 400);
  await say(`praise_${n % PRAISE.length}`, fill(PRAISE[n % PRAISE.length]));
  t.face('think');
}

async function finishTask(s, { star, newItem }) {
  s.done = true; s.star = star;
  let gain = ECONOMY.taskCoins + (star ? ECONOMY.starBonus : 0) + (newItem ? ECONOMY.newItemBonus : 0);
  logEvent('task_complete', { type: s.type, item: s.item, star, coins: gain });
  const el = app.firstElementChild;
  const ov = document.createElement('div');
  ov.className = 'overlay';
  ov.innerHTML = `<div class="card">
    <div>${heroSVG(hero(), { face: 'win', aura: true })}</div>
    <div class="stars">${star ? STAR : ''}</div>
    <div class="gain">+${gain} ${BOLT_SVG}</div>
    <button class="big" id="cont">מַמְשִׁיכִים</button></div>`;
  el.appendChild(ov);
  sfx.win();
  // count coins up
  const num = el.querySelector('#coinNum');
  for (let k = 0; k < gain; k++) { S.coins++; num.textContent = S.coins; if (k % 3 === 0) sfx.coin(); await wait(45); }
  save();
  say('task_done', star ? `וָאוּ! עָשִׂיתָ אֶת זֶה לְבַד! קִבַּלְתָּ כּוֹכָב וְ-${gain} בְּרָקִים!` : `כׇּל הַכָּבוֹד! קִבַּלְתָּ ${gain} בְּרָקִים!`);
  ov.querySelector('#cont').onclick = () => {
    session.i++;
    session.justMoved = true;
    if (session.i >= session.stations.length) endSession(); else showMap();
  };
}

function skipTask(s) {
  logEvent('task_skip', { type: s.type, item: s.item });
  s.done = true;
  session.i++; session.justMoved = true;
  if (session.i >= session.stations.length) endSession(); else showMap();
}

// ---------- Trace ----------
function traceTask(s) {
  const t = taskShell(s);
  const isL = s.kind === 'letter';
  const g = isL ? LETTERS[s.item] : NUMBERS[s.item];
  const st = itemStat(`${s.kind}:${s.item}`);
  const newItem = st.done === 0;
  st.seen++;
  let rep = 0, helpedAny = false, tracer = null;
  const intro = isL ? `בּוֹא נְצַיֵּר אֶת הָאוֹת ${g.name}! ${g.name}, כְּמוֹ ${g.word}. מַתְחִילִים מֵהַנְּקֻדָּה הַיְּרֻקָּה` :
                      `בּוֹא נְצַיֵּר אֶת הַמִּסְפָּר ${g.name}! מַתְחִילִים מֵהַנְּקֻדָּה הַיְּרֻקָּה`;
  const again = isL ? `עוֹד פַּעַם ${g.name}!` : `עוֹד פַּעַם ${g.name}!`;
  const keyBase = `${s.kind}_${s.item}`;

  const L = ladder({
    onHint: () => { tracer.setHint(1); helpedAny = true; },
    onDemo: async () => {
      helpedAny = true;
      say('demo', `תִּרְאֶה אֵיךְ ${hero().name} עוֹשֶׂה אֶת זֶה`);
      await tracer.demo();
      tracer.setHint(2); tracer.widen(1.6);
      await say('your_turn', 'עַכְשָׁיו אַתָּה!');
    },
  });

  function mount() {
    tracer && tracer.destroy();
    L.reset();
    tracer = createTracer(t.board, g, {
      color: hero().suit,
      onMiss: () => { logEvent('attempt', { type: 'trace', item: s.item, ok: false, n: L.misses + 1 }); L.miss(); },
      onDone: async () => {
        logEvent('attempt', { type: 'trace', item: s.item, ok: true, n: L.misses + 1 });
        await repSuccess(t, rep, s.item);
        rep++;
        if (rep >= ECONOMY.reps) {
          st.done++; if (helpedAny) st.helped++; else st.solo++; save();
          if (isL) S.letterIdx++; else S.numberIdx++;
          tracer.destroy();
          return finishTask(s, { star: !helpedAny, newItem });
        }
        mount();
        say(`${keyBase}_again`, again);
      },
    });
  }
  mount();
  say(`${keyBase}_intro`, intro);
  t.onAgain(() => say(`${keyBase}_intro`, intro));
  t.onSkip(() => { tracer.destroy(); skipTask(s); });
}

// ---------- Find the letter ----------
const SIMILAR = [['ב', 'כ'], ['ה', 'ח'], ['ד', 'ר'], ['ו', 'ז'], ['ס', 'ם'], ['ג', 'נ']];
function similar(a, b) { return SIMILAR.some(([x, y]) => (x === a && y === b) || (x === b && y === a)); }

function findTask(s) {
  const t = taskShell(s);
  const known = pool(LETTER_ORDER, S.letterIdx - 1 < 0 ? 0 : S.letterIdx - 1, 3);
  let rep = 0, helpedAny = false, target, ask;
  let L;

  function round() {
    target = rep === 0 ? s.item : (Math.random() < 0.4 ? s.item : rnd(known));
    const others = shuffle(known.filter(x => x !== target && !similar(x, target))).slice(0, 2);
    while (others.length < 2) {
      const extra = LETTER_ORDER.find(x => x !== target && !others.includes(x) && !similar(x, target));
      others.push(extra);
    }
    const opts = shuffle([target, ...others]);
    t.board.innerHTML = `<div class="choices">${opts.map(o => `<button class="choice" data-v="${o}">${o}</button>`).join('')}</div>`;
    L = ladder({
      onHint: () => { helpedAny = true; t.board.querySelector(`[data-v="${target}"]`).classList.add('wiggle'); },
      onDemo: async () => {
        helpedAny = true;
        t.board.querySelectorAll('.choice').forEach(b => b.classList.toggle('dim', b.dataset.v !== target));
        t.board.querySelector(`[data-v="${target}"]`).classList.add('glow');
        await say(`this_is_${target}`, `הִנֵּה הָאוֹת ${LETTERS[target].name}! תִּלְחַץ עָלֶיהָ`);
      },
    });
    ask = () => say(`find_${target}`, `אֵיפֹה הָאוֹת ${LETTERS[target].name}?`);
    ask();
    t.board.querySelectorAll('.choice').forEach(b => b.onclick = async () => {
      const v = b.dataset.v;
      if (v === target) {
        logEvent('attempt', { type: 'find', item: target, ok: true, n: L.misses + 1 });
        b.classList.add('right');
        itemStat(`letter:${target}`)[L.misses ? 'helped' : 'solo']++;
        t.board.querySelectorAll('.choice').forEach(x => x.onclick = null);
        await repSuccess(t, rep, target);
        rep++;
        if (rep >= ECONOMY.reps) return finishTask(s, { star: !helpedAny, newItem: false });
        round();
      } else {
        logEvent('attempt', { type: 'find', item: target, ok: false, n: L.misses + 1 });
        await say(`this_is_${v}_short`, `זֹאת ${LETTERS[v].name}`);
        L.miss();
      }
    });
  }
  round();
  t.onAgain(() => ask());
  t.onSkip(() => skipTask(s));
}

// ---------- Count ----------
function countTask(s) {
  const t = taskShell(s);
  const maxN = Math.max(3, Math.min(10, S.numberIdx));
  let rep = 0, helpedAny = false, n, ask, L;

  function round() {
    n = rep === 0 ? Math.min(+s.item, maxN) : 1 + Math.floor(Math.random() * maxN);
    const opts = new Set([n]);
    while (opts.size < 3) { const d = 1 + Math.floor(Math.random() * Math.max(4, maxN)); opts.add(d); }
    t.board.innerHTML = `<div class="count-wrap">
      <div class="bolts">${Array.from({ length: n }, (_, i) => `<button data-i="${i}">${BOLT_SVG}</button>`).join('')}</div>
      <div class="choices">${shuffle([...opts]).map(o => `<button class="choice" data-v="${o}">${o}</button>`).join('')}</div></div>`;
    let counted = 0;
    t.board.querySelectorAll('.bolts button').forEach(b => b.onclick = () => {
      if (b.classList.contains('counted')) return;
      b.classList.add('counted'); counted++;
      sfx.tick(counted);
      say(`num_${counted}`, NUMBERS[counted].name);
    });
    L = ladder({
      onHint: () => { helpedAny = true; countAloud(false); },
      onDemo: async () => {
        helpedAny = true;
        await countAloud(true);
        t.board.querySelectorAll('.choice').forEach(b => b.classList.toggle('dim', +b.dataset.v !== n));
        t.board.querySelector(`.choice[data-v="${n}"]`).classList.add('glow');
      },
    });
    async function countAloud(all) {
      const bs = [...t.board.querySelectorAll('.bolts button')];
      bs.forEach(b => b.classList.remove('counted'));
      for (let i = 0; i < bs.length; i++) {
        bs[i].classList.add('counted'); sfx.tick(i);
        await say(`num_${i + 1}`, NUMBERS[i + 1].name);
      }
      if (all) await say(`there_are_${n}`, `יֵשׁ ${NUMBERS[n].name}!`);
    }
    ask = () => say('how_many', 'כַּמָּה בְּרָקִים יֵשׁ? בּוֹא נִסְפֹּר! תִּגַּע בְּכׇל בָּרָק');
    ask();
    t.board.querySelectorAll('.choice').forEach(b => b.onclick = async () => {
      const v = +b.dataset.v;
      if (v === n) {
        logEvent('attempt', { type: 'count', item: n, ok: true, n: L.misses + 1 });
        b.classList.add('right');
        itemStat(`number:${n}`)[L.misses ? 'helped' : 'solo']++;
        t.board.querySelectorAll('.choice').forEach(x => x.onclick = null);
        await repSuccess(t, rep, n);
        rep++;
        if (rep >= ECONOMY.reps) return finishTask(s, { star: !helpedAny, newItem: false });
        round();
      } else {
        logEvent('attempt', { type: 'count', item: n, ok: false, n: L.misses + 1 });
        L.miss();
      }
    });
  }
  round();
  t.onAgain(() => ask());
  t.onSkip(() => skipTask(s));
}

// ---------- End ----------
function endSession() {
  logEvent('session_end', { stars: session.stations.filter(s => s.star).length });
  const stars = session.stations.filter(s => s.star).length;
  const el = screen(`<div class="center">
    <div class="hero-big">${heroSVG(hero(), { face: 'win', aura: true })}</div>
    <div class="stars">${STAR.repeat(stars)}</div>
    ${coinsHTML()}
    <button class="big" id="more">עוֹד סִבּוּב!</button></div>`);
  sfx.win();
  say('session_end', `${CHILD_NAME}, אַתָּה גִּבּוֹר-עַל! נִתְרָאֶה מָחָר!`);
  el.querySelector('#more').onclick = () => { sfx.zap(); session = buildSession(); showMap(); };
}

start();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
