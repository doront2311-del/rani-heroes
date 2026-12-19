// Connect-the-dots shapes (engine E8), points in a 100x100 box, in drawing order.
// Number dots use 10 points; the track world may use any count.
export interface DotShape {
  id: string;
  points: [number, number][];
  /** Closed outline (last point joins the first). */
  closed: boolean;
  color: string;
}

export const DOT_SHAPES: DotShape[] = [
  { id: "star", closed: true, color: "#facc15",
    points: [[50, 8], [61, 38], [93, 38], [67, 57], [77, 90], [50, 70], [23, 90], [33, 57], [7, 38], [39, 38]] },
  { id: "house", closed: true, color: "#f97316",
    points: [[20, 90], [20, 50], [10, 50], [50, 12], [90, 50], [80, 50], [80, 90], [60, 90], [60, 65], [40, 65]] },
  { id: "fish", closed: true, color: "#38bdf8",
    points: [[10, 50], [30, 28], [55, 22], [75, 35], [92, 20], [92, 80], [75, 65], [55, 78], [30, 72], [18, 60]] },
  { id: "rocket", closed: true, color: "#a855f7",
    points: [[50, 6], [64, 26], [64, 62], [80, 82], [62, 78], [50, 92], [38, 78], [20, 82], [36, 62], [36, 26]] },
  { id: "boat", closed: true, color: "#22c55e",
    points: [[8, 60], [92, 60], [78, 85], [22, 85], [8, 60], [48, 60], [48, 10], [80, 52], [48, 52], [48, 60]] },
];
