// Pure geometry for the speed track (SPEC S6): is the pen on the track, how far along,
// and accuracy = share of drawing time spent inside.
export type P = readonly [number, number];

export interface TrackGeo {
  pts: P[];
  /** Cumulative length at each point. */
  cum: number[];
  length: number;
}

export function geo(points: readonly P[]): TrackGeo {
  const cum = [0];
  for (let i = 1; i < points.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  }
  return { pts: [...points], cum, length: cum[cum.length - 1] };
}

/** Closest point on the track: distance to it and its position along the track (0..length). */
export function project(g: TrackGeo, p: P): { dist: number; along: number; at: P } {
  let best = { dist: Infinity, along: 0, at: g.pts[0] as P };
  for (let i = 1; i < g.pts.length; i++) {
    const [ax, ay] = g.pts[i - 1];
    const [bx, by] = g.pts[i];
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / len2));
    const at: P = [ax + t * dx, ay + t * dy];
    const dist = Math.hypot(p[0] - at[0], p[1] - at[1]);
    if (dist < best.dist) best = { dist, along: g.cum[i - 1] + t * Math.sqrt(len2), at };
  }
  return best;
}

/** Point at a given distance along the track. */
export function pointAt(g: TrackGeo, along: number): P {
  const d = Math.max(0, Math.min(g.length, along));
  for (let i = 1; i < g.pts.length; i++) {
    if (g.cum[i] >= d) {
      const seg = g.cum[i] - g.cum[i - 1] || 1;
      const t = (d - g.cum[i - 1]) / seg;
      return [g.pts[i - 1][0] + t * (g.pts[i][0] - g.pts[i - 1][0]), g.pts[i - 1][1] + t * (g.pts[i][1] - g.pts[i - 1][1])];
    }
  }
  return g.pts[g.pts.length - 1];
}

export interface Sample {
  /** ms timestamp */
  t: number;
  inside: boolean;
}

/** Share of drawing time spent inside the track (0..1). Gaps longer than maxGapMs (pen lifted) don't count. */
export function timeInside(samples: readonly Sample[], maxGapMs = 250): number {
  let inside = 0;
  let total = 0;
  for (let i = 1; i < samples.length; i++) {
    const dt = samples[i].t - samples[i - 1].t;
    if (dt <= 0 || dt > maxGapMs) continue;
    total += dt;
    if (samples[i - 1].inside) inside += dt;
  }
  if (total === 0) return samples.length && samples.every((s) => s.inside) ? 1 : 0;
  return inside / total;
}

/**
 * Hero chases the pen along the track: full speed while the pen is inside, slowed outside
 * (never stops, never fails). Returns the hero's new position along the track.
 */
export function chase(hero: number, target: number, inside: boolean, dtMs: number, speed: number, slowFactor: number): number {
  if (target <= hero) return hero;
  const step = speed * (inside ? 1 : slowFactor) * dtMs;
  return Math.min(target, hero + step);
}

/** Stars (1..3) for a finished track. */
export function trackStars(acc: number, thresholds: readonly [number, number, number]): 1 | 2 | 3 {
  if (acc >= thresholds[2]) return 3;
  if (acc >= thresholds[1]) return 2;
  return 1;
}

/** Track width for track #i of n (narrowing). */
export function widthFor(i: number, n: number, from: number, to: number): number {
  if (n <= 1) return from;
  return from + ((to - from) * i) / (n - 1);
}
