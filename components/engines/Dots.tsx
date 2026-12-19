"use client";
// Engine E8 "connect the dots": tap (or draw through) the dots in order; each dot says its number.
// A wrong dot just wiggles. When the last dot joins, the shape fills in.
import { useState } from "react";
import type { DotShape } from "@/config/shapes";
import { getVoice } from "@/lib/audio";
import { playSfx } from "@/lib/audio/sfx";
import type { Assist } from "@/lib/mission";

export default function Dots({
  shape,
  labels,
  dotVoice,
  assist,
  showNext = false,
  locked,
  onWrong,
  onDone,
}: {
  shape: DotShape;
  /** Text inside each dot (numbers) or null for plain dots. */
  labels: (string | null)[];
  dotVoice?: (i: number) => string | undefined;
  assist: Assist;
  /** Always light the next dot (shapes without numbers). */
  showNext?: boolean;
  locked: boolean;
  onWrong: () => void;
  onDone: () => void;
}) {
  const [next, setNext] = useState(0);
  const [shake, setShake] = useState<number | null>(null);
  const pts = shape.points;
  const done = next >= pts.length;
  const lineTo = done && shape.closed ? [...pts.slice(0, next), pts[0]] : pts.slice(0, next);
  const poly = lineTo.map((p) => p.join(",")).join(" ");

  const tap = (i: number) => {
    if (locked || done) return;
    if (i !== next) {
      setShake(i);
      setTimeout(() => setShake(null), 500);
      onWrong();
      return;
    }
    playSfx("tap");
    const v = dotVoice?.(i);
    const said = v ? getVoice().say(v) : Promise.resolve();
    setNext(i + 1);
    if (i + 1 === pts.length) {
      playSfx("win");
      void said.then(onDone);
    }
  };

  return (
    <svg viewBox="-8 -8 116 116" className="h-[80vh] w-auto touch-none" data-testid="dots">
      {done && <polygon points={pts.map((p) => p.join(",")).join(" ")} fill={shape.color} opacity="0.85" className="anim-pop" />}
      <polyline points={poly} fill="none" stroke="#f8fafc" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
      {pts.map((p, i) => {
        const glow = (showNext || assist !== "none") && i === next;
        return (
          <g
            key={i}
            onPointerDown={() => tap(i)}
            data-testid="dot"
            data-index={i}
            className={shake === i ? "anim-wiggle" : ""}
            style={{ transformOrigin: `${p[0]}px ${p[1]}px`, cursor: "pointer" }}
          >
            <circle cx={p[0]} cy={p[1]} r="7" fill="transparent" />
            <circle cx={p[0]} cy={p[1]} r={glow ? 5.4 : 4.4} fill={i < next ? "#22c55e" : glow ? "#facc15" : "#f8fafc"} />
            {labels[i] && (
              <text x={p[0]} y={p[1] + 2} textAnchor="middle" fontSize="5.2" fontWeight="bold" fill="#0f172a" style={{ pointerEvents: "none" }}>
                {labels[i]}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
