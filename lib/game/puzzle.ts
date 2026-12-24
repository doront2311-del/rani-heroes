// Letter puzzle (SPEC S3, E4): cut a letter's strokes into pieces, and decide which piece fits where. Pure.
import type { Pt } from "../content/letters.ts";
import { shuffle } from "./pick.ts";

type Rnd = () => number;
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export const lineLength = (l: Pt[]) => l.slice(1).reduce((s, p, i) => s + dist(l[i], p), 0);

export function bounds(l: Pt[]) {
  const xs = l.map((p) => p[0]);
  const ys = l.map((p) => p[1]);
  const x = Math.min(...xs), y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

export function center(l: Pt[]): Pt {
  const b = bounds(l);
  return [b.x + b.w / 2, b.y + b.h / 2];
}

/** The point at distance `d` along the line, and the index of the segment it is on. */
function pointAt(l: Pt[], d: number): { p: Pt; seg: number } {
  let left = d;
  for (let i = 1; i < l.length; i++) {
    const len = dist(l[i - 1], l[i]);
    if (left <= len || i === l.length - 1) {
      const t = len === 0 ? 0 : Math.min(1, left / len);
      return { p: [l[i - 1][0] + (l[i][0] - l[i - 1][0]) * t, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * t], seg: i };
    }
    left -= len;
  }
  return { p: l[0], seg: 1 };
}

export function splitAt(l: Pt[], d: number): [Pt[], Pt[]] {
  const { p, seg } = pointAt(l, d);
  const same = (q: Pt) => dist(p, q) < 0.01;
  return [[...l.slice(0, seg).filter((q) => !same(q)), p], [p, ...l.slice(seg).filter((q) => !same(q))]];
}

/**
 * Cut a letter into `count` pieces: the longest piece is cut around its middle, a bit differently
 * each time. Every stroke is at least one piece, and nothing gets shorter than `minPiece`, so a
 * letter can give more or fewer pieces than asked.
 */
export function cutLetter(strokes: Pt[][], count: number, minPiece: number, rnd: Rnd = Math.random): Pt[][] {
  const pieces = strokes.map((s) => [...s]);
  while (pieces.length < count) {
    const lens = pieces.map(lineLength);
    const i = lens.indexOf(Math.max(...lens));
    if (lens[i] < 2 * minPiece) break;
    const d = Math.min(lens[i] - minPiece, Math.max(minPiece, lens[i] * (0.35 + 0.3 * rnd())));
    pieces.splice(i, 1, ...splitAt(pieces[i], d));
  }
  return pieces;
}

/** Same shape and size up to `tol`, wherever it is (pieces are never rotated). */
export function sameShape(a: Pt[], b: Pt[], tol: number): boolean {
  const N = 12;
  const norm = (l: Pt[]) => {
    const c = center(l), len = lineLength(l);
    return Array.from({ length: N + 1 }, (_, i) => { const { p } = pointAt(l, (len * i) / N); return [p[0] - c[0], p[1] - c[1]] as Pt; });
  };
  const x = norm(a), y = norm(b);
  const worst = (z: Pt[]) => Math.max(...x.map((p, i) => dist(p, z[i])));
  return Math.min(worst(y), worst([...y].reverse())) <= tol;
}

/** Extra pieces from other letters; none of them looks like a piece of this letter or like each other. */
export function distractorPieces(slots: Pt[][], others: Pt[][][], n: number, minPiece: number, tol: number, rnd: Rnd = Math.random): Pt[][] {
  const out: Pt[][] = [];
  for (const strokes of others) {
    if (out.length >= n) break;
    const fit = shuffle(cutLetter(strokes, strokes.length + 1, minPiece, rnd), rnd)
      .find((p) => lineLength(p) >= minPiece && ![...slots, ...out].some((s) => sameShape(p, s, tol)));
    if (fit) out.push(fit);
  }
  return out;
}

export type Drop = { kind: "fit"; slot: number } | { kind: "wrong"; slot: number } | { kind: "none" };

/** A piece dropped with its center at `at`: the nearest empty slot in reach that it fits, else a wrong slot, else nothing. */
export function dropPiece(piece: Pt[], at: Pt, slots: Pt[][], filled: readonly number[], snap: number, tol: number): Drop {
  const near = slots
    .map((s, slot) => ({ slot, d: dist(center(s), at) }))
    .filter((s) => s.d <= snap && !filled.includes(s.slot))
    .sort((a, b) => a.d - b.d);
  if (near.length === 0) return { kind: "none" };
  const fit = near.find((s) => sameShape(piece, slots[s.slot], tol));
  return fit ? { kind: "fit", slot: fit.slot } : { kind: "wrong", slot: near[0].slot };
}
