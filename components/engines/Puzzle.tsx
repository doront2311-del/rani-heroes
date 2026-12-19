"use client";
// Engine E4 "puzzle": the letter's strokes are the pieces. Drag each onto its see-through place;
// close enough snaps. Done when every piece is in place.
import { useRef, useState } from "react";
import { GAME } from "@/config/game";
import type { Stroke } from "@/config/letters";
import { playSfx } from "@/lib/audio/sfx";

const pathD = (s: Stroke) => s.map((p, i) => `${i ? "L" : "M"}${p[0]} ${p[1]}`).join(" ");
const COLORS = ["#f97316", "#22c55e", "#a855f7", "#eab308"];

export default function Puzzle({
  strokes,
  scatter,
  locked,
  onDone,
}: {
  strokes: Stroke[];
  /** Start offset of each piece (box units). */
  scatter: [number, number][];
  locked: boolean;
  onDone: () => void;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const [off, setOff] = useState<[number, number][]>(scatter);
  const [placed, setPlaced] = useState<boolean[]>(() => strokes.map(() => false));
  const drag = useRef<{ i: number; id: number; from: [number, number]; base: [number, number] } | null>(null);

  const toBox = (x: number, y: number): [number, number] => {
    const m = svg.current?.getScreenCTM();
    if (!m) return [0, 0];
    const p = new DOMPoint(x, y).matrixTransform(m.inverse());
    return [p.x, p.y];
  };

  const down = (i: number) => (e: React.PointerEvent) => {
    if (locked || placed[i] || drag.current) return;
    try {
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
    } catch {
      /* synthetic */
    }
    drag.current = { i, id: e.pointerId, from: toBox(e.clientX, e.clientY), base: off[i] };
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const p = toBox(e.clientX, e.clientY);
    setOff((o) => o.map((v, j) => (j === d.i ? [d.base[0] + p[0] - d.from[0], d.base[1] + p[1] - d.from[1]] : v)));
  };
  const up = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    const p = toBox(e.clientX, e.clientY);
    const o: [number, number] = [d.base[0] + p[0] - d.from[0], d.base[1] + p[1] - d.from[1]];
    if (Math.hypot(o[0], o[1]) <= GAME.puzzle.snapDist) {
      playSfx("tap");
      setOff((all) => all.map((v, j) => (j === d.i ? [0, 0] : v)));
      const next = placed.map((v, j) => v || j === d.i);
      setPlaced(next);
      if (next.every(Boolean)) onDone();
    }
  };

  return (
    <svg
      ref={svg}
      viewBox="-60 -10 220 120"
      className="h-[78vh] w-auto touch-none"
      data-testid="puzzle"
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      <rect x="-5" y="-5" width="110" height="110" rx="10" fill="#ffffff22" />
      {strokes.map((s, i) => (
        <path key={`g${i}`} d={pathD(s)} fill="none" stroke="#cbd5e1" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" opacity="0.5" />
      ))}
      {strokes.map((s, i) => (
        <g
          key={i}
          transform={`translate(${off[i][0]} ${off[i][1]})`}
          onPointerDown={down(i)}
          data-testid="piece"
          data-placed={placed[i]}
          data-dx={off[i][0]}
          data-dy={off[i][1]}
          style={{ cursor: "grab" }}
        >
          {/* wide invisible hit area */}
          <path d={pathD(s)} fill="none" stroke="transparent" strokeWidth="26" strokeLinecap="round" />
          <path d={pathD(s)} fill="none" stroke={COLORS[i % COLORS.length]} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ))}
    </svg>
  );
}
