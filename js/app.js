import { LETTERS, NUMBERS, LETTER_ORDER, NUMBER_ORDER, CHILD_NAME, ECONOMY, HEROES, PRAISE, GEAR, LETTER_PICS, EN_WORDS, START_HEROES } from './content.js';
import { say, sfx, stopVoice } from './audio.js';
import { heroSVG, BOLT_SVG } from './hero.js';
import { createTracer } from './trace.js';
import { lk } from './lines.js';

const KEY = 'rani-heroes-v1';
const STAR = '<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path d="M12 2l3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21.1l1.4-7L2 9.3l7-.8z" fill="#ffd23f" stroke="#10183a" stroke-width="1.5" stroke-linejoin="round"/></svg>';
const SPEAKER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#fff"/><path d="M16 8a5 5 0 010 8M18.5 5.5a8.5 8.5 0 010 13" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
const HOME = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11L12 3l9 8v10h-6v-6H9v6H3z" fill="#fff"/></svg>';
const BAG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1 13H6z" fill="#ffd23f" stroke="#10183a" stroke-width="1.6" stroke-linejoin="round"/><path d="M9 10V6a3 3 0 016 0v4" fill="none" stroke="#10183a" stroke-width="1.8" stroke-linecap="round"/></svg>';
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
const S = Object.assign({ hero: null, coins: 0, letterIdx: 0, numberIdx: 0, enIdx: 0, items: {}, log: [], owned: [], gear: [], heroes: [...START_HEROES] }, load());
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} }
function logEvent(type, data) { S.log.push({ t: Date.now(), type, ...data }); if (S.log.length > 3000) S.log.shift(); save(); }
function itemStat(k) { return (S.items[k] ||= { seen: 0, done: 0, helped: 0, solo: 0 }); }

const hero = () => HEROES[S.hero || 'zik'];
const H = (o = {}) => heroSVG(hero(), { ...o, gear: S.gear });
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
    <div class="hero-big">${H({ face: 'happy', aura: true })}</div>
    <button class="big" id="go">יאללה!</button></div>`);
  el.querySelector('#go').onclick = () => {
    sfx.unlock(); sfx.zap();
    logEvent('session_start', { hero: S.hero });
    if (!S.hero) pickHero(); else greet();
  };
}

function pickHero() {
  const el = screen(`<div class="center">
    <div class="pick">${Object.entries(HEROES).filter(([k]) => S.heroes.includes(k)).map(([k, h]) =>
      `<button data-k="${k}">${heroSVG(h, { face: 'happy', arm: 'down', gear: S.gear })}<span>${h.name}</span></button>`).join('')}</div></div>`);
  say('pick_hero');
  el.querySelectorAll('[data-k]').forEach(b => b.onclick = async () => {
    const h = HEROES[b.dataset.k];
    if (b.dataset.sel) {
      S.hero = b.dataset.k; save(); sfx.zap(); greet(); return;
    }
    el.querySelectorAll('[data-k]').forEach(x => { x.style.borderColor = 'transparent'; delete x.dataset.sel; });
    b.style.borderColor = '#ffd23f'; b.dataset.sel = 1;
    say(`hero_${b.dataset.k}`);
  });
}

async function greet() {
  hub();
  await say(`hello_${S.hero}`);
  if (app.querySelector('.worlds')) say('hub_q');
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
    ].map(s => ({ ...s, done: false, star: false, after: nextStation })),
  };
}
function nextStation() {
  session.i++; session.justMoved = true;
  if (session.i >= session.stations.length) endSession(); else showMap();
}

const MAP_POS = [[14, 62], [36, 40], [62, 58], [84, 36]]; // [right%, top%]

function showMap() {
  const st = session.stations;
  const el = screen(`<div class="bar">${coinsHTML()}<div class="segs"></div><button class="icon-btn" id="home" aria-label="בית">${HOME}</button></div>
    <div class="map">
      <svg class="road" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d="M${100 - MAP_POS[0][0]} ${MAP_POS[0][1]} ${MAP_POS.slice(1).map(p => `L${100 - p[0]} ${p[1]}`).join(' ')}" stroke="#10183a" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" style="stroke-width:34px"/>
        <path d="M${100 - MAP_POS[0][0]} ${MAP_POS[0][1]} ${MAP_POS.slice(1).map(p => `L${100 - p[0]} ${p[1]}`).join(' ')}" stroke="#ffd23f" fill="none" stroke-dasharray="1 3" stroke-linecap="round" vector-effect="non-scaling-stroke" style="stroke-width:10px"/>
      </svg>
      ${st.map((s, i) => `<button class="station ${s.done ? 'done' : i === session.i ? 'next' : 'locked'}" data-i="${i}" style="right:${MAP_POS[i][0]}%;top:${MAP_POS[i][1]}%">
        ${s.star ? `<span class="star">${STAR}</span>` : ''}${stationIcon(s)}</button>`).join('')}
      <div class="map-hero" id="mh">${H({ face: 'happy', arm: 'down' })}</div>
    </div>`);
  const mh = el.querySelector('#mh');
  const at = Math.min(session.i, 3);
  const from = Math.max(0, at - (session.justMoved ? 1 : 0));
  mh.style.right = MAP_POS[from][0] + '%'; mh.style.top = MAP_POS[from][1] + '%';
  if (from !== at) requestAnimationFrame(() => requestAnimationFrame(() => { mh.style.right = MAP_POS[at][0] + '%'; mh.style.top = MAP_POS[at][1] + '%'; sfx.zap(); }));
  session.justMoved = false;
  el.querySelector('#home').onclick = () => { sfx.soft(); hub(); };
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
  const fn = { trace: traceTask, find: findTask, count: countTask, like: likeTask, group: groupTask, plus: plusTask, ensay: enSayTask, enfind: enFindTask }[s.type];
  return fn(s);
}

// ---------- Task shell ----------
function taskShell(s) {
  const el = screen(`<div class="bar">${coinsHTML()}
      <div class="segs">${Array.from({ length: ECONOMY.reps }, () => '<div class="seg"></div>').join('')}</div>
      <button class="icon-btn" id="again" aria-label="שוב">${SPEAKER}</button>
      <button class="icon-btn" id="skip" aria-label="דלג">${SKIP}</button>
      <button class="icon-btn" id="home" aria-label="בית">${HOME}</button></div>
    <div class="task"><div class="board" id="board"></div><div class="side" id="side"></div></div>`);
  const side = el.querySelector('#side');
  const face = f => { side.innerHTML = H({ face: f, arm: f === 'win' ? 'up' : 'down', aura: f === 'win' }); };
  face('think');
  el.querySelector('#home').onclick = () => { if (s.cleanup) s.cleanup(); sfx.soft(); hub(); };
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
      if (misses === 1) await say('try_again');
      else if (misses === 2) { onHint(); await say('hint'); }
      else await onDemo();
    },
  };
}

async function repSuccess(t, n, item) {
  sfx.rep(n); t.seg(n); t.face('win');
  const flash = document.createElement('div'); flash.className = 'flash'; t.el.appendChild(flash); setTimeout(() => flash.remove(), 400);
  await say(`praise_${(n + Math.floor(Math.random() * 3)) % PRAISE.length}`);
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
    <div>${H({ face: 'win', aura: true })}</div>
    <div class="stars">${star ? STAR : ''}</div>
    <div class="gain">+${gain} ${BOLT_SVG}</div>
    <button class="big" id="cont">מַמְשִׁיכִים</button></div>`;
  el.appendChild(ov);
  sfx.win();
  // count coins up
  const num = el.querySelector('#coinNum');
  for (let k = 0; k < gain; k++) { S.coins++; num.textContent = S.coins; if (k % 3 === 0) sfx.coin(); await wait(45); }
  save();
  say(star ? 'task_done_star' : 'task_done');
  ov.querySelector('#cont').onclick = () => s.after();
}

function skipTask(s) {
  logEvent('task_skip', { type: s.type, item: s.item });
  s.done = true;
  s.after();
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
  const keyBase = isL ? lk(s.item) : `n${s.item}`;

  const L = ladder({
    onHint: () => { tracer.setHint(1); helpedAny = true; },
    onDemo: async () => {
      helpedAny = true;
      say(`demo_${S.hero || 'zik'}`);
      await tracer.demo();
      tracer.setHint(2); tracer.widen(1.6);
      await say('your_turn');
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
        say(`${keyBase}_again`);
      },
    });
  }
  mount();
  s.cleanup = () => tracer && tracer.destroy();
  say(`${keyBase}_intro`);
  t.onAgain(() => say(`${keyBase}_intro`));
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
        await say(`${lk(target)}_show`);
      },
    });
    ask = () => say(`${lk(target)}_find`);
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
        await say(`${lk(v)}_name`);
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
      say(`n${counted}_say`);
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
        await say(`n${i + 1}_say`);
      }
      if (all) await say(`n${n}_there_are`);
    }
    ask = () => say('how_many');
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

// ---------- Hub: pick a world ----------
const curLetter = () => LETTER_ORDER[S.letterIdx % LETTER_ORDER.length];
const curNumber = () => NUMBER_ORDER[S.numberIdx % NUMBER_ORDER.length];
const curWord = () => EN_WORDS[S.enIdx % EN_WORDS.length];

function hubBar() {
  return `<div class="bar">${coinsHTML()}<div class="segs"></div>
    <button class="icon-btn hero-btn" id="heroBtn" aria-label="גיבור">${H({ face: 'happy', arm: 'down' })}</button>
    <button class="icon-btn shop-btn" id="shopBtn" aria-label="חנות">${BAG}</button></div>`;
}
function wireBar(el) {
  el.querySelector('#heroBtn').onclick = () => { sfx.zap(); pickHero(); };
  el.querySelector('#shopBtn').onclick = () => { sfx.zap(); shop(); };
}

function hub() {
  const el = screen(`${hubBar()}
    <div class="worlds">
      <button class="world w-he" data-w="he"><span class="w-ico">א</span></button>
      <button class="world w-en" data-w="en"><span class="w-ico">🐶</span><span class="w-tag">Hi!</span></button>
      <button class="world w-num" data-w="num"><span class="w-ico">123</span></button>
      <button class="world w-trip" data-w="trip"><span class="w-ico">🗺️</span></button>
    </div>`);
  wireBar(el);
  el.querySelectorAll('.world').forEach(b => b.onclick = () => {
    sfx.zap();
    const w = b.dataset.w;
    logEvent('world', { w });
    if (w === 'trip') { session = buildSession(); showMap(); say('w_trip'); return; }
    world(w);
  });
}

// activity cards per world: [type, kind, icon html]
const ACTS = {
  he: () => [
    { type: 'trace', kind: 'letter', item: curLetter(), icon: `<b>${curLetter()}</b><i>✏️</i>` },
    { type: 'find', kind: 'letter', item: curLetter(), icon: `<b>${curLetter()}</b><i>❓</i>` },
    { type: 'like', kind: 'letter', item: curLetter(), icon: `<b>${curLetter()}</b><i>${LETTER_PICS[curLetter()]}</i>` },
  ],
  num: () => [
    { type: 'trace', kind: 'number', item: curNumber(), icon: `<b>${curNumber()}</b><i>✏️</i>` },
    { type: 'count', kind: 'number', item: curNumber(), icon: `<span class="mini-bolts">${BOLT_SVG.repeat(3)}</span><i>❓</i>` },
    { type: 'group', kind: 'number', item: curNumber(), icon: `<b>${curNumber()}</b><i>👉</i><span class="mini-bolts">${BOLT_SVG.repeat(2)}</span>` },
    { type: 'plus', kind: 'number', item: 0, icon: `<b class="ltr">1+2</b>` },
  ],
  en: () => [
    { type: 'ensay', kind: 'en', item: curWord().w, icon: `<b>${curWord().pic}</b><i>🗣️</i>` },
    { type: 'enfind', kind: 'en', item: curWord().w, icon: `<b>${curWord().pic}</b><i>👂</i>` },
  ],
};

function world(w) {
  const acts = ACTS[w]();
  const el = screen(`<div class="bar">${coinsHTML()}<div class="segs"></div><button class="icon-btn" id="home" aria-label="בית">${HOME}</button></div>
    <div class="acts">${acts.map((a, i) => `<button class="act w-${w}" data-i="${i}">${a.icon}</button>`).join('')}</div>`);
  el.querySelector('#home').onclick = () => { sfx.soft(); hub(); };
  say(`w_${w}`);
  el.querySelectorAll('.act').forEach(b => b.onclick = () => {
    sfx.zap();
    const a = acts[+b.dataset.i];
    runStation({ ...a, done: false, star: false, after: () => world(w) });
  });
}

// ---------- Shop ----------
function shop() {
  let sel = null;
  const el = screen(`<div class="bar">${coinsHTML()}<div class="segs"></div><button class="icon-btn" id="home" aria-label="בית">${HOME}</button></div>
    <div class="shop"><div class="shop-hero" id="sh"></div><div class="shelf" id="shelf"></div></div>`);
  el.querySelector('#home').onclick = () => { sfx.soft(); hub(); };
  const draw = () => {
    el.querySelector('#sh').innerHTML = H({ face: 'happy', aura: true });
    el.querySelector('#coinNum').textContent = S.coins;
    const gear = GEAR.map(g => ({ key: 'g:' + g.id, own: S.owned.includes(g.id), on: S.gear.includes(g.id), price: g.price,
      pic: heroSVG(hero(), { face: 'happy', arm: 'down', gear: [g.id] }) }));
    const heroes = Object.entries(HEROES).filter(([, h]) => h.price).map(([k, h]) => ({ key: 'h:' + k, own: S.heroes.includes(k), on: S.hero === k, price: h.price,
      pic: heroSVG(h, { face: 'happy', arm: 'down' }) }));
    el.querySelector('#shelf').innerHTML = [...gear, ...heroes].map(x => `<button class="item ${x.own ? 'own' : ''} ${x.on ? 'on' : ''} ${sel === x.key ? 'sel' : ''}" data-k="${x.key}">
      ${x.pic}${x.own ? (x.on ? '<span class="tag">✔</span>' : '') : `<span class="price">${x.price}${BOLT_SVG}</span>`}</button>`).join('');
    el.querySelectorAll('.item').forEach(b => b.onclick = () => tap(b.dataset.k));
  };
  function tap(key) {
    const [t, id] = key.split(':');
    const own = t === 'g' ? S.owned.includes(id) : S.heroes.includes(id);
    if (own) {
      if (t === 'g') {
        const on = S.gear.includes(id);
        S.gear = on ? S.gear.filter(x => x !== id) : [...S.gear, id];
        say(on ? 'wear_off' : 'wear_on'); sfx.zap();
      } else { S.hero = id; sfx.zap(); say(`hello_${id}`); }
      save(); sel = null; draw(); return;
    }
    const price = t === 'g' ? GEAR.find(g => g.id === id).price : HEROES[id].price;
    if (sel !== key) { sel = key; sfx.tick(1); say(t === 'g' ? `item_${id}` : `herobuy_${id}`); draw(); return; }
    if (S.coins < price) { sfx.soft(); say('buy_no'); return; }
    S.coins -= price;
    if (t === 'g') { S.owned.push(id); S.gear.push(id); } else { S.heroes.push(id); S.hero = id; }
    logEvent('buy', { item: key, price });
    save(); sel = null; sfx.win(); say('buy_ok'); draw();
  }
  draw();
  say('shop_hi');
}

// ---------- Letter like what? (letter -> picture) ----------
function likeTask(s) {
  const t = taskShell(s);
  const known = pool(LETTER_ORDER, S.letterIdx, 3);
  let rep = 0, helpedAny = false, target, ask, L;
  function round() {
    target = rep === 0 ? s.item : rnd(known);
    const others = shuffle(LETTER_ORDER.filter(x => x !== target)).slice(0, 2);
    const opts = shuffle([target, ...others]);
    t.board.innerHTML = `<div class="like"><div class="big-letter">${target}</div>
      <div class="choices pics">${opts.map(o => `<button class="choice pic" data-v="${o}">${LETTER_PICS[o]}</button>`).join('')}</div></div>`;
    L = ladder({
      onHint: () => { helpedAny = true; t.board.querySelector(`[data-v="${target}"]`).classList.add('wiggle'); },
      onDemo: async () => {
        helpedAny = true;
        t.board.querySelectorAll('.choice').forEach(b => b.classList.toggle('dim', b.dataset.v !== target));
        t.board.querySelector(`[data-v="${target}"]`).classList.add('glow');
        await say(`${lk(target)}_like`);
      },
    });
    ask = () => say(`${lk(target)}_like_q`);
    ask();
    t.board.querySelectorAll('.choice').forEach(b => b.onclick = async () => {
      const v = b.dataset.v;
      if (v === target) {
        logEvent('attempt', { type: 'like', item: target, ok: true, n: L.misses + 1 });
        b.classList.add('right');
        t.board.querySelectorAll('.choice').forEach(x => x.onclick = null);
        await say(`${lk(target)}_like`);
        await repSuccess(t, rep, target);
        rep++;
        if (rep >= ECONOMY.reps) return finishTask(s, { star: !helpedAny, newItem: false });
        round();
      } else {
        logEvent('attempt', { type: 'like', item: target, ok: false, n: L.misses + 1 });
        await say(`w_${lk(v)}`);
        L.miss();
      }
    });
  }
  round();
  t.onAgain(() => ask());
  t.onSkip(() => skipTask(s));
}

// ---------- Match a number to a group ----------
const boltsHTML = n => `<span class="grp">${Array.from({ length: n }, () => BOLT_SVG).join('')}</span>`;
function groupTask(s) {
  const t = taskShell(s);
  const maxN = Math.max(3, Math.min(10, S.numberIdx + 1));
  let rep = 0, helpedAny = false, n, ask, L;
  function round() {
    n = rep === 0 ? Math.min(+s.item, maxN) : 1 + Math.floor(Math.random() * maxN);
    const opts = new Set([n]);
    while (opts.size < 3) { const d = 1 + Math.floor(Math.random() * Math.max(4, maxN)); if (Math.abs(d - n) >= 1) opts.add(d); }
    t.board.innerHTML = `<div class="group-wrap"><div class="big-letter num">${n}</div>
      <div class="groups">${shuffle([...opts]).map(o => `<button class="choice grp-btn" data-v="${o}">${boltsHTML(o)}</button>`).join('')}</div></div>`;
    L = ladder({
      onHint: () => { helpedAny = true; t.board.querySelector(`.grp-btn[data-v="${n}"]`).classList.add('wiggle'); },
      onDemo: async () => {
        helpedAny = true;
        const right = t.board.querySelector(`.grp-btn[data-v="${n}"]`);
        t.board.querySelectorAll('.grp-btn').forEach(b => b.classList.toggle('dim', b !== right));
        right.classList.add('glow');
        const bs = [...right.querySelectorAll('svg')];
        for (let i = 0; i < bs.length; i++) { bs[i].classList.add('counted'); sfx.tick(i); await say(`n${i + 1}_say`); }
      },
    });
    ask = () => say(`n${n}_group`);
    ask();
    t.board.querySelectorAll('.grp-btn').forEach(b => b.onclick = async () => {
      const v = +b.dataset.v;
      if (v === n) {
        logEvent('attempt', { type: 'group', item: n, ok: true, n: L.misses + 1 });
        b.classList.add('right');
        itemStat(`number:${n}`)[L.misses ? 'helped' : 'solo']++;
        t.board.querySelectorAll('.grp-btn').forEach(x => x.onclick = null);
        await say(`n${n}_there_are`);
        await repSuccess(t, rep, n);
        rep++;
        if (rep >= ECONOMY.reps) return finishTask(s, { star: !helpedAny, newItem: false });
        round();
      } else {
        logEvent('attempt', { type: 'group', item: n, ok: false, n: L.misses + 1 });
        await say(`n${v}_there_are`);
        L.miss();
      }
    });
  }
  round();
  t.onAgain(() => ask());
  t.onSkip(() => skipTask(s));
}

// ---------- Simple addition with bolts ----------
function plusTask(s) {
  const t = taskShell(s);
  const maxSum = S.numberIdx >= 6 ? 10 : 5;
  let rep = 0, helpedAny = false, a, b, c, ask, L;
  function round() {
    c = 2 + Math.floor(Math.random() * (maxSum - 1));
    a = 1 + Math.floor(Math.random() * (c - 1)); b = c - a;
    const opts = new Set([c]);
    while (opts.size < 3) { const d = 1 + Math.floor(Math.random() * maxSum); opts.add(d); }
    t.board.innerHTML = `<div class="count-wrap"><div class="sum ltr">${boltsHTML(a)}<span class="op">+</span>${boltsHTML(b)}<span class="op">=</span><span class="op">?</span></div>
      <div class="choices">${shuffle([...opts]).map(o => `<button class="choice" data-v="${o}">${o}</button>`).join('')}</div></div>`;
    async function countAll() {
      const bs = [...t.board.querySelectorAll('.sum svg')];
      bs.forEach(x => x.classList.remove('counted'));
      for (let i = 0; i < bs.length; i++) { bs[i].classList.add('counted'); sfx.tick(i); await say(`n${i + 1}_say`); }
    }
    L = ladder({
      onHint: async () => { helpedAny = true; await countAll(); },
      onDemo: async () => {
        helpedAny = true;
        await countAll();
        t.board.querySelectorAll('.choice').forEach(x => x.classList.toggle('dim', +x.dataset.v !== c));
        t.board.querySelector(`.choice[data-v="${c}"]`).classList.add('glow');
        await say(`p_${a}_${b}_ans`);
      },
    });
    ask = () => say(`p_${a}_${b}`);
    ask();
    t.board.querySelectorAll('.choice').forEach(x => x.onclick = async () => {
      const v = +x.dataset.v;
      if (v === c) {
        logEvent('attempt', { type: 'plus', item: `${a}+${b}`, ok: true, n: L.misses + 1 });
        x.classList.add('right');
        t.board.querySelectorAll('.choice').forEach(y => y.onclick = null);
        await say(`p_${a}_${b}_ans`);
        await repSuccess(t, rep, c);
        rep++;
        if (rep >= ECONOMY.reps) return finishTask(s, { star: !helpedAny, newItem: false });
        round();
      } else {
        logEvent('attempt', { type: 'plus', item: `${a}+${b}`, ok: false, n: L.misses + 1 });
        L.miss();
      }
    });
  }
  round();
  t.onAgain(() => ask());
  t.onSkip(() => skipTask(s));
}

// ---------- English: hear and say (Dad confirms) ----------
function enPool() { return EN_WORDS.slice(0, Math.max(3, (S.enIdx % EN_WORDS.length) + 1)); }
function enSayTask(s) {
  const t = taskShell(s);
  let rep = 0, word;
  const pool_ = enPool();
  const first = EN_WORDS.find(e => e.w === s.item);
  async function round() {
    word = rep === 0 ? first : rnd(pool_);
    t.board.innerHTML = `<div class="ensay"><div class="big-pic">${word.pic}</div>
      <div class="dad-row"><button class="dad-btn hear" id="hear">🔊</button><button class="dad-btn ok" id="ok">✔</button></div></div>`;
    const ok = t.board.querySelector('#ok');
    t.board.querySelector('#hear').onclick = () => say(`en_${word.w}`);
    ok.onclick = async () => {
      ok.onclick = null;
      logEvent('attempt', { type: 'ensay', item: word.w, ok: true, n: 1 });
      await repSuccess(t, rep, word.w);
      rep++;
      if (rep >= ECONOMY.reps) {
        if (s.item === curWord().w) S.enIdx++;
        save();
        return finishTask(s, { star: true, newItem: false });
      }
      round();
    };
    await say(`en_${word.w}_teach`);
    await say('en_your_turn');
  }
  round();
  t.onAgain(() => say(`en_${word.w}_teach`));
  t.onSkip(() => skipTask(s));
}

// ---------- English: where is the ...? ----------
function enFindTask(s) {
  const t = taskShell(s);
  const pool_ = enPool();
  let rep = 0, helpedAny = false, target, ask, L;
  function round() {
    target = rep === 0 ? EN_WORDS.find(e => e.w === s.item) : rnd(pool_);
    const others = shuffle(EN_WORDS.filter(e => e.w !== target.w)).slice(0, 2);
    const opts = shuffle([target, ...others]);
    t.board.innerHTML = `<div class="choices pics">${opts.map(o => `<button class="choice pic" data-v="${o.w}">${o.pic}</button>`).join('')}</div>`;
    L = ladder({
      onHint: () => { helpedAny = true; t.board.querySelector(`[data-v="${target.w}"]`).classList.add('wiggle'); },
      onDemo: async () => {
        helpedAny = true;
        t.board.querySelectorAll('.choice').forEach(b => b.classList.toggle('dim', b.dataset.v !== target.w));
        t.board.querySelector(`[data-v="${target.w}"]`).classList.add('glow');
        await say(`en_${target.w}_teach`);
      },
    });
    ask = () => say(`en_${target.w}_where`);
    ask();
    t.board.querySelectorAll('.choice').forEach(b => b.onclick = async () => {
      const v = b.dataset.v;
      if (v === target.w) {
        logEvent('attempt', { type: 'enfind', item: v, ok: true, n: L.misses + 1 });
        b.classList.add('right');
        t.board.querySelectorAll('.choice').forEach(x => x.onclick = null);
        await say(`en_${v}`);
        await repSuccess(t, rep, v);
        rep++;
        if (rep >= ECONOMY.reps) return finishTask(s, { star: !helpedAny, newItem: false });
        round();
      } else {
        logEvent('attempt', { type: 'enfind', item: target.w, ok: false, n: L.misses + 1 });
        await say(`en_${v}`);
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
    <div class="hero-big">${H({ face: 'win', aura: true })}</div>
    <div class="stars">${STAR.repeat(stars)}</div>
    ${coinsHTML()}
    <div class="row"><button class="big" id="more">עוֹד סִבּוּב!</button><button class="icon-btn big-ico" id="home" aria-label="בית">${HOME}</button></div></div>`);
  sfx.win();
  say('session_end');
  el.querySelector('#more').onclick = () => { sfx.zap(); session = buildSession(); showMap(); };
  el.querySelector('#home').onclick = () => { sfx.soft(); hub(); };
}

start();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
