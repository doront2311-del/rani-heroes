// Pure tracing checker (S2). No DOM, no I/O. Coordinates are in the 100x100 template box.
//
// Given the template strokes of a letter/number and what the child drew, it measures:
// - coverage: share of the template path that has ink within `tolerance`
// - stray: share of the ink that is far from the template (scribbling)
// - order: template strokes were drawn in order
// - direction: each template stroke was drawn in its direction
// - mirror: the drawing matches the left-right mirror of the template better
// and returns ok / fail / mirrored with a 0..1 score.

export type Point = readonly [number, number];
export type Stroke = readonly Point[];

export type TraceLevel = 1 | 2 | 3;
export type TraceResult = "ok" | "fail" | "mirrored";
export type TraceHint = "coverage" | "stray" | "order" | "direction" | "mirror" | null;

export interface TraceParams {
  tolerance: readonly [number, number, number];
  minCoverage: readonly [number, number, number];
  maxStray: readonly [number, number, number];
  mirrorMargin: number;
}

export interface TraceCheck {
  result: TraceResult;
  score: number;
  coverage: number;
  stray: number;
  orderOk: boolean;
  directionOk: boolean;
  /** What to tell the child (level 2 turns a direction problem into a gentle hint). */
  hint: TraceHint;
}

const STEP = 2;

function dist(a: Point, b: Point) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

/** Evenly spaced points along a polyline (keeps both ends). */
export function resample(stroke: Stroke, step = STEP): Point[] {
  if (stroke.length === 0) return [];
  const out: Point[] = [stroke[0]];
  let carry = 0;
  for (let i = 1; i < stroke.length; i++) {
    const a = stroke[i - 1];
    const b = stroke[i];
    const len = dist(a, b);
    let t = step - carry;
    while (t <= len) {
      out.push([a[0] + ((b[0] - a[0]) * t) / len, a[1] + ((b[1] - a[1]) * t) / len]);
      t += step;
    }
    carry = len - (t - step);
  }
  const last = stroke[stroke.length - 1];
  if (dist(out[out.length - 1], last) > 0.01) out.push(last);
  return out;
}

export function mirrorStrokes(strokes: readonly Stroke[]): Stroke[] {
  return strokes.map((s) => s.map(([x, y]) => [100 - x, y] as Point));
}

interface TemplatePoint {
  p: Point;
  stroke: number;
  /** 0..1 position along its stroke. */
  t: number;
}

function templatePoints(strokes: readonly Stroke[]): TemplatePoint[] {
  return strokes.flatMap((s, stroke) => {
    const pts = resample(s);
    return pts.map((p, i) => ({ p, stroke, t: pts.length > 1 ? i / (pts.length - 1) : 0 }));
  });
}

function isClosed(s: Stroke) {
  return s.length > 2 && dist(s[0], s[s.length - 1]) < 3;
}

/** Core measurement against one template (used for the template and its mirror). */
function measure(template: readonly Stroke[], drawn: readonly Stroke[], tol: number) {
  const tpl = templatePoints(template);
  // Ink in drawing order: the global index is the time order across strokes.
  const ink = drawn.flatMap((s) => resample(s, 1.5));
  if (ink.length === 0 || tpl.length === 0) {
    return { coverage: 0, stray: 1, orderOk: false, directionOk: false };
  }

  let covered = 0;
  for (const tp of tpl) {
    if (ink.some((q) => dist(q, tp.p) <= tol)) covered++;
  }
  const coverage = covered / tpl.length;

  // Assign each ink point to its nearest template point.
  const nearest = ink.map((q) => {
    let best = tpl[0];
    let bd = Infinity;
    for (const tp of tpl) {
      const d = dist(q, tp.p);
      if (d < bd) {
        bd = d;
        best = tp;
      }
    }
    return { tp: best, d: bd };
  });
  const stray = nearest.filter((n) => n.d > tol * 1.25).length / ink.length;

  // Order: mean time index of the ink that belongs to each template stroke must increase.
  const nStrokes = template.length;
  const sums = new Array(nStrokes).fill(0);
  const counts = new Array(nStrokes).fill(0);
  nearest.forEach((n, i) => {
    if (n.d <= tol) {
      sums[n.tp.stroke] += i;
      counts[n.tp.stroke]++;
    }
  });
  let orderOk = true;
  let prev = -Infinity;
  for (let s = 0; s < nStrokes; s++) {
    if (counts[s] === 0) continue;
    const mean = sums[s] / counts[s];
    if (mean < prev) orderOk = false;
    prev = mean;
  }

  // Direction: along each template stroke, the ink must move forward (t increasing).
  let directionOk = true;
  for (let s = 0; s < nStrokes; s++) {
    const closed = isClosed(template[s]);
    let fwd = 0;
    let back = 0;
    let last: number | null = null;
    nearest.forEach((n) => {
      if (n.tp.stroke !== s || n.d > tol) return;
      if (last !== null) {
        const d = n.tp.t - last;
        if (!(closed && Math.abs(d) > 0.5)) {
          if (d > 0) fwd += d;
          else back -= d;
        }
      }
      last = n.tp.t;
    });
    if (fwd + back > 0.2 && back > fwd) directionOk = false;
  }

  return { coverage, stray, orderOk, directionOk };
}

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

export function checkTrace(
  template: readonly Stroke[],
  drawn: readonly Stroke[],
  level: TraceLevel,
  params: TraceParams,
): TraceCheck {
  const li = level - 1;
  const tol = params.tolerance[li];
  const m = measure(template, drawn, tol);
  const score = clamp01(m.coverage * (1 - m.stray));

  const passesShape = m.coverage >= params.minCoverage[li] && m.stray <= params.maxStray[li];

  // Mirror check: does the drawing fit the mirrored shape clearly better?
  const mm = measure(mirrorStrokes(template), drawn, tol);
  const mirrorScore = clamp01(mm.coverage * (1 - mm.stray));
  const mirrorFits = mm.coverage >= params.minCoverage[li] && mm.stray <= params.maxStray[li];
  if (mirrorFits && mirrorScore > score + params.mirrorMargin) {
    return { result: "mirrored", score, ...m, hint: "mirror" };
  }

  if (!passesShape) {
    const hint: TraceHint = m.coverage < params.minCoverage[li] ? "coverage" : "stray";
    return { result: "fail", score, ...m, hint };
  }
  if (level === 3) {
    if (!m.orderOk) return { result: "fail", score, ...m, hint: "order" };
    if (!m.directionOk) return { result: "fail", score, ...m, hint: "direction" };
  }
  const hint: TraceHint = level === 2 && (!m.directionOk || !m.orderOk) ? "direction" : null;
  return { result: "ok", score, ...m, hint };
}

/** Stars (1-3) from a 0..1 score, using stars.byAccuracy thresholds. */
export function starsFromScore(score: number, thresholds: readonly [number, number, number]): 0 | 1 | 2 | 3 {
  if (score >= thresholds[2]) return 3;
  if (score >= thresholds[1]) return 2;
  if (score >= thresholds[0]) return 1;
  return 0;
}
