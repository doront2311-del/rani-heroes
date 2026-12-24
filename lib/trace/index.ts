// Checks a traced letter against its template (SPEC S2). Pure: no DOM, no I/O.
// All points are in the template's 100x100 box.
import type { Pt } from "../content/letters.ts";

export type TraceLevel = 1 | 2 | 3;
export type TraceResult = "ok" | "fail" | "mirrored";

export type TraceOptions = {
  level: TraceLevel;
  tolerance: number; // max distance from the line
  minCoverage: number; // share of the template that must be covered
  minPrecision: number; // share of the ink that must lie near the template
  minStrokeCoverage: number; // every stroke must be covered at least this much
  mirrorMargin: number;
};

export type TraceCheck = {
  result: TraceResult;
  score: number; // 0..1
  coverage: number;
  precision: number;
  orderOk: boolean;
  directionOk: boolean;
  /** Level 2: covered well but drawn in the wrong direction or order → show the arrow. */
  directionHint: boolean;
};

const STEP = 2;
const PRECISION_SLACK = 1.25;

/** Points every `step` units along a polyline. */
export function resample(line: Pt[], step = STEP): Pt[] {
  if (line.length === 0) return [];
  const out: Pt[] = [line[0]];
  for (let i = 1; i < line.length; i++) {
    const [x0, y0] = line[i - 1];
    const [x1, y1] = line[i];
    const len = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.max(1, Math.ceil(len / step));
    for (let j = 1; j <= n; j++) out.push([x0 + ((x1 - x0) * j) / n, y0 + ((y1 - y0) * j) / n]);
  }
  return out;
}

function distToSegment(p: Pt, a: Pt, b: Pt): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy;
  const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

function distToLines(p: Pt, lines: Pt[][]): number {
  let best = Infinity;
  for (const line of lines) {
    if (line.length === 1) best = Math.min(best, Math.hypot(p[0] - line[0][0], p[1] - line[0][1]));
    for (let i = 1; i < line.length; i++) best = Math.min(best, distToSegment(p, line[i - 1], line[i]));
  }
  return best;
}

function shareWithin(points: Pt[], lines: Pt[][], tol: number): number {
  if (points.length === 0) return 0;
  let n = 0;
  for (const p of points) if (distToLines(p, lines) <= tol) n++;
  return n / points.length;
}

/** Index along the template samples of the sample nearest to p. */
function nearestIndex(p: Pt, samples: Pt[]): number {
  let best = 0;
  let bd = Infinity;
  samples.forEach((s, i) => {
    const d = Math.hypot(p[0] - s[0], p[1] - s[1]);
    if (d < bd) { bd = d; best = i; }
  });
  return best;
}

function fit(template: Pt[][], ink: Pt[][], tol: number) {
  const tSamples = template.map((s) => resample(s));
  const inkSamples = ink.map((s) => resample(s));
  const allT = tSamples.flat();
  const allInk = inkSamples.flat();
  const coverage = shareWithin(allT, ink, tol);
  const precision = shareWithin(allInk, template, tol * PRECISION_SLACK);
  const strokeMin = Math.min(...tSamples.map((t) => shareWithin(t, ink, tol)));
  return { tSamples, inkSamples, coverage, precision, strokeMin };
}

export const mirrorX = (lines: Pt[][]): Pt[][] => lines.map((l) => l.map(([x, y]) => [100 - x, y] as Pt));

export function checkTrace(template: Pt[][], ink: Pt[][], o: TraceOptions): TraceCheck {
  const strokes = ink.filter((s) => s.length > 0);
  const empty: TraceCheck = { result: "fail", score: 0, coverage: 0, precision: 0, orderOk: false, directionOk: false, directionHint: false };
  if (strokes.length === 0) return empty;

  const { tSamples, coverage, precision, strokeMin } = fit(template, strokes, o.tolerance);
  const score = Math.min(1, coverage * Math.min(1, precision / Math.max(o.minPrecision, 0.01)));
  const passes = coverage >= o.minCoverage && precision >= o.minPrecision && strokeMin >= o.minStrokeCoverage;

  // Which template stroke each ink stroke mostly follows, and whether it runs start → end.
  let orderOk = true;
  let directionOk = true;
  const firstHit: number[] = template.map(() => Infinity);
  strokes.forEach((s, si) => {
    const pts = resample(s);
    const counts = template.map(() => 0);
    for (const p of pts) {
      let bi = -1;
      let bd = Infinity;
      template.forEach((t, ti) => {
        const d = distToLines(p, [t]);
        if (d < bd) { bd = d; bi = ti; }
      });
      if (bd <= o.tolerance * 1.5 && bi >= 0) counts[bi]++;
    }
    const ti = counts.indexOf(Math.max(...counts));
    if (counts[ti] === 0) return;
    firstHit[ti] = Math.min(firstHit[ti], si);
    const near = pts.filter((p) => distToLines(p, [template[ti]]) <= o.tolerance * 1.5);
    if (near.length >= 2 && tSamples[ti].length > 2) {
      const a = nearestIndex(near[0], tSamples[ti]);
      const b = nearestIndex(near[near.length - 1], tSamples[ti]);
      // A closed shape (ס) starts and ends at the same place: accept either way round.
      const t = template[ti];
      const closed = Math.hypot(t[0][0] - t[t.length - 1][0], t[0][1] - t[t.length - 1][1]) < 5;
      if (!closed && b < a) directionOk = false;
    }
  });
  const hits = firstHit.filter((v) => v !== Infinity);
  for (let i = 1; i < hits.length; i++) if (hits[i] < hits[i - 1]) orderOk = false;

  // Mirror: the ink fits the flipped letter clearly better than the real one.
  const m = fit(mirrorX(template), strokes, o.tolerance);
  const mirroredScore = m.coverage * Math.min(1, m.precision / Math.max(o.minPrecision, 0.01));
  const mirroredPasses = m.coverage >= o.minCoverage && m.precision >= o.minPrecision && m.strokeMin >= o.minStrokeCoverage;
  if (mirroredPasses && mirroredScore > score + o.mirrorMargin) {
    return { result: "mirrored", score, coverage, precision, orderOk, directionOk, directionHint: true };
  }

  const strokeRulesOk = orderOk && directionOk;
  if (!passes) return { result: "fail", score, coverage, precision, orderOk, directionOk, directionHint: false };
  if (o.level === 3 && !strokeRulesOk) {
    return { result: "fail", score, coverage, precision, orderOk, directionOk, directionHint: true };
  }
  return { result: "ok", score, coverage, precision, orderOk, directionOk, directionHint: o.level === 2 && !strokeRulesOk };
}
