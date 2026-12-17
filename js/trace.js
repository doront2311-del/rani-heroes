// Guided tracing engine: the child traces each stroke in order with the pen.
// Forgiving by design: lifting the pen keeps progress, only leaving the path counts as a miss.
import { sfx } from './audio.js';

let penSeen = false;

function densify(stroke, step = 1) {
  const out = [];
  for (let i = 0; i < stroke.length - 1; i++) {
    const [x1, y1] = stroke[i], [x2, y2] = stroke[i + 1];
    const d = Math.hypot(x2 - x1, y2 - y1);
    const n = Math.max(1, Math.round(d / step));
    for (let k = 0; k < n; k++) out.push([x1 + ((x2 - x1) * k) / n, y1 + ((y2 - y1) * k) / n]);
  }
  out.push(stroke[stroke.length - 1]);
  return out;
}

export function createTracer(host, glyph, { tolerance = 11, color = '#ffd23f', onMiss, onDone } = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'trace-canvas';
  host.appendChild(canvas);
  const c2 = canvas.getContext('2d');
  const strokes = glyph.strokes.map(s => densify(s));
  let si = 0, prog = 0, drawing = false, hint = 0, tol = tolerance, demoT = null, done = false;
  let ink = [];
  let scale = 1, ox = 0, oy = 0, raf = 0, t0 = performance.now();

  function resize() {
    const r = host.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = r.width * dpr; canvas.height = r.height * dpr;
    canvas.style.width = r.width + 'px'; canvas.style.height = r.height + 'px';
    const s = Math.min(r.width, r.height) * 0.92;
    scale = (s / 100) * dpr;
    ox = ((r.width - s) / 2) * dpr; oy = ((r.height - s) / 2) * dpr;
  }
  const ro = new ResizeObserver(resize); ro.observe(host); resize();

  const X = p => ox + p[0] * scale, Y = p => oy + p[1] * scale;
  const toUnits = e => {
    const r = canvas.getBoundingClientRect(); const dpr = window.devicePixelRatio || 1;
    return [(((e.clientX - r.left) * dpr) - ox) / scale, (((e.clientY - r.top) * dpr) - oy) / scale];
  };

  function path(pts, upto = pts.length) {
    c2.beginPath();
    for (let i = 0; i < upto; i++) i ? c2.lineTo(X(pts[i]), Y(pts[i])) : c2.moveTo(X(pts[i]), Y(pts[i]));
  }

  function draw(now) {
    const t = (now - t0) / 1000;
    c2.clearRect(0, 0, canvas.width, canvas.height);
    c2.lineCap = 'round'; c2.lineJoin = 'round';
    // guide
    strokes.forEach(s => { path(s); c2.strokeStyle = 'rgba(255,255,255,.9)'; c2.lineWidth = 16 * scale; c2.stroke(); });
    strokes.forEach(s => { path(s); c2.strokeStyle = '#c9d6ff'; c2.lineWidth = 12 * scale; c2.stroke(); });
    // dashed centre line for the current stroke
    if (!done && strokes[si]) {
      path(strokes[si]); c2.setLineDash([2 * scale, 3 * scale]); c2.strokeStyle = '#5b6fb8'; c2.lineWidth = 1.2 * scale; c2.stroke(); c2.setLineDash([]);
    }
    // completed strokes and current progress
    for (let i = 0; i < si && i < strokes.length; i++) { path(strokes[i]); c2.strokeStyle = color; c2.lineWidth = 12 * scale; c2.stroke(); }
    if (strokes[si] && prog > 0) { path(strokes[si], prog + 1); c2.strokeStyle = color; c2.lineWidth = 12 * scale; c2.stroke(); }
    // child's ink
    if (ink.length > 1) { path(ink); c2.strokeStyle = '#10183a'; c2.lineWidth = 3 * scale; c2.stroke(); }
    // demo hand
    if (demoT) {
      const { s, i } = demoT;
      for (let k = 0; k < s; k++) { path(strokes[k]); c2.strokeStyle = color; c2.lineWidth = 12 * scale; c2.stroke(); }
      if (strokes[s]) {
        path(strokes[s], i + 1); c2.strokeStyle = color; c2.lineWidth = 12 * scale; c2.stroke();
        const p = strokes[s][Math.min(i, strokes[s].length - 1)];
        c2.beginPath(); c2.arc(X(p), Y(p), 6 * scale, 0, 7); c2.fillStyle = '#e8243c'; c2.fill();
      }
    } else if (!done && strokes[si]) {
      const cur = strokes[si];
      const start = cur[prog];
      // start dot, pulsing more when hinting
      const pulse = 1 + (hint ? 0.35 : 0.12) * Math.sin(t * 6);
      c2.beginPath(); c2.arc(X(start), Y(start), 6.5 * scale * pulse, 0, 7); c2.fillStyle = '#19b36b'; c2.fill();
      c2.lineWidth = 1.2 * scale; c2.strokeStyle = '#fff'; c2.stroke();
      // hint: a little light running along the stroke
      if (hint >= 1) {
        const k = Math.floor(((t * 40) % (cur.length - prog))) + prog;
        const p = cur[k];
        c2.beginPath(); c2.arc(X(p), Y(p), 3.5 * scale, 0, 7); c2.fillStyle = '#ff9f1c'; c2.fill();
      }
      // arrow at start showing direction
      const a = cur[Math.min(prog + 6, cur.length - 1)];
      const ang = Math.atan2(a[1] - start[1], a[0] - start[0]);
      const ax = X(start) + Math.cos(ang) * 11 * scale, ay = Y(start) + Math.sin(ang) * 11 * scale;
      c2.save(); c2.translate(ax, ay); c2.rotate(ang);
      c2.beginPath(); c2.moveTo(3 * scale, 0); c2.lineTo(-2.5 * scale, -3 * scale); c2.lineTo(-2.5 * scale, 3 * scale); c2.closePath();
      c2.fillStyle = '#19b36b'; c2.fill(); c2.restore();
    }
    raf = requestAnimationFrame(draw);
  }
  raf = requestAnimationFrame(draw);

  function accept(e) {
    if (e.pointerType === 'pen') penSeen = true;
    if (penSeen && e.pointerType === 'touch') return false; // palm rejection once a pen is in use
    return true;
  }

  function down(e) {
    if (done || demoT || !accept(e)) return;
    e.preventDefault();
    const p = toUnits(e);
    const cur = strokes[si];
    const sp = cur[prog];
    if (Math.hypot(p[0] - sp[0], p[1] - sp[1]) <= tol + 4) {
      drawing = true; ink = [p];
      canvas.setPointerCapture(e.pointerId);
    } else {
      sfx.soft();
    }
  }

  function move(e) {
    if (!drawing || !accept(e)) return;
    e.preventDefault();
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of evs) {
      const p = toUnits(ev);
      ink.push(p);
      const cur = strokes[si];
      let best = -1, bd = 1e9;
      for (let k = Math.max(0, prog - 4); k < Math.min(cur.length, prog + 14); k++) {
        const d = Math.hypot(p[0] - cur[k][0], p[1] - cur[k][1]);
        if (d < bd) { bd = d; best = k; }
      }
      if (bd > tol) { miss(); return; }
      if (best > prog) prog = best;
      if (prog >= cur.length - 2) { strokeDone(); return; }
    }
  }

  function up() {
    if (!drawing) return;
    drawing = false; ink = [];
    const cur = strokes[si];
    if (cur && prog >= cur.length * 0.9) strokeDone();
  }

  function miss() {
    drawing = false; ink = []; prog = 0;
    onMiss && onMiss();
  }

  function strokeDone() {
    drawing = false; ink = [];
    sfx.tick(si);
    si++; prog = 0;
    if (si >= strokes.length) { done = true; onDone && onDone(); }
  }

  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);

  return {
    setHint(level) { hint = level; },
    widen(f) { tol = tolerance * f; },
    demo() {
      return new Promise(resolve => {
        si = 0; prog = 0; drawing = false; ink = [];
        demoT = { s: 0, i: 0 };
        const tick = () => {
          if (!demoT) return resolve();
          demoT.i += 2;
          if (demoT.i >= strokes[demoT.s].length) { demoT.s++; demoT.i = 0; }
          if (demoT.s >= strokes.length) { setTimeout(() => { demoT = null; resolve(); }, 500); return; }
          setTimeout(tick, 22);
        };
        tick();
      });
    },
    destroy() { cancelAnimationFrame(raf); ro.disconnect(); canvas.remove(); },
  };
}
