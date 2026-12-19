// Speed tracks (appendix D): 15 fixed tracks from easy to hard, each opens after the one before.
// Points in a 160x100 landscape box, in running order (right → left first, like reading Hebrew).
// Mazes add dead-end branches drawn as track too; only the main path counts.
import { GAME } from "./game.ts";

type Pt = [number, number];

export interface TrackDef {
  id: number;
  kind: "path" | "maze";
  points: Pt[];
  branches: Pt[][];
  width: number;
}

const N = 15;
const width = (i: number) => Math.round(GAME.track.widthFrom + ((GAME.track.widthTo - GAME.track.widthFrom) * i) / (N - 1));

function fn(f: (t: number) => Pt, steps = 60): Pt[] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const [x, y] = f(i / steps);
    return [Math.round(x * 10) / 10, Math.round(y * 10) / 10] as Pt;
  });
}

const R = 145; // start x (right side)
const L = 15; // end x (left side)

const shapes: { kind: TrackDef["kind"]; points: Pt[]; branches?: Pt[][] }[] = [
  { kind: "path", points: [[R, 50], [L, 50]] }, // 1 straight
  { kind: "path", points: [[R, 15], [L, 85]] }, // 2 diagonal
  { kind: "path", points: fn((t) => [R - (R - L) * t, 80 - 60 * Math.sin(Math.PI * t)]) }, // 3 arc
  { kind: "path", points: fn((t) => [R - (R - L) * t, 50 + 22 * Math.sin(2 * Math.PI * 1.5 * t)]) }, // 4 soft wave
  { kind: "path", points: [[R, 25], [118, 75], [91, 25], [64, 75], [37, 25], [L, 75]] }, // 5 wide zigzag
  { kind: "path", points: [[R, 30], [129, 70], [113, 30], [97, 70], [81, 30], [65, 70], [49, 30], [33, 70], [L, 30]] }, // 6 tight zigzag
  { kind: "path", points: fn((t) => { const a = 2 * Math.PI * t; return [R - (R - L) * t - 35 * Math.sin(a), 70 - 24 * (1 - Math.cos(a))]; }, 90) }, // 7 loop
  { kind: "path", points: fn((t) => { const a = 2 * Math.PI * t; const m = Math.min(1, Math.max(0, (Math.abs(t - 0.5) - 0.18) / 0.1)); return [R - (R - L) * t - 35 * Math.sin(a), 70 - 24 * (1 - Math.cos(a)) + 12 * m * Math.sin(5 * a)]; }, 140) }, // 8 waves + loop
  { kind: "path", points: fn((t) => { const a = 5 * Math.PI * t; const r = 42 * (1 - t) + 4; return [80 + r * 1.6 * Math.cos(a), 50 + r * Math.sin(a)]; }, 120) }, // 9 spiral in
  { kind: "path", points: fn((t) => { const a = 5 * Math.PI * t; const r = 42 * t + 4; return [80 + r * 1.6 * Math.cos(a), 50 + r * Math.sin(a)]; }, 120) }, // 10 spiral out
  { kind: "maze", points: [[R, 20], [100, 20], [100, 80], [55, 80], [55, 20], [L, 20]], branches: [[[100, 50], [130, 50]], [[55, 50], [30, 50]]] }, // 11 easy maze
  { kind: "path", points: fn((t) => { const a = 2 * Math.PI * t; return [80 + 55 * Math.sin(a), 50 + 30 * Math.sin(2 * a)]; }, 120) }, // 12 figure eight
  { kind: "maze", points: [[R, 15], [120, 15], [120, 50], [90, 50], [90, 15], [60, 15], [60, 85], [30, 85], [30, 50], [L, 50]], branches: [[[120, 50], [120, 85], [100, 85]], [[60, 50], [75, 50]], [[30, 85], [15, 85]]] }, // 13 medium maze
  { kind: "path", points: [[R, 20], [R, 80], [110, 80], [110, 20], [80, 20], [80, 80], [50, 80], [50, 20], [L, 20]] }, // 14 sharp turns
  { kind: "maze", points: [[R, 10], [R, 40], [115, 40], [115, 10], [85, 10], [85, 90], [55, 90], [55, 40], [30, 40], [30, 10], [L, 10]], branches: [[[115, 40], [115, 65], [100, 65]], [[85, 50], [68, 50]], [[55, 90], [20, 90], [20, 60]], [[30, 40], [30, 70]], [[R, 40], [R, 85], [110, 85]]] }, // 15 big maze
];

export const TRACKS: TrackDef[] = shapes.map((s, i) => ({ id: i + 1, kind: s.kind, points: s.points, branches: s.branches ?? [], width: width(i) }));
