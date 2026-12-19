"use client";
// Writing board (engine E1, SPEC S2). Ink goes on a <canvas> straight from pointer events so the
// line keeps up with the pen; the guide (dots / see-through / blank, arrow, demo) is SVG.
// The check runs in lib/trace once the pen has rested for GAME.trace.settleMs.
import { useEffect, useRef, useState } from "react";
import { GAME } from "@/config/game";
import type { Stroke as DefStroke } from "@/config/letters";
import { getVoice } from "@/lib/audio";
import { track } from "@/lib/events";
import type { Assist } from "@/lib/mission";
import { checkTrace, type Point, type TraceLevel } from "@/lib/trace";
import { canDraw, easier, type Stage } from "@/lib/trace/plan";
import { dayOf } from "@/lib/learning";
import { weekOf } from "@/lib/parent/metrics";
import { putSample } from "@/lib/store/db";
import { now } from "@/lib/time";
import { useSettings } from "../settings";

const pathD = (s: DefStroke) => s.map((p, i) => `${i ? "L" : "M"}${p[0]} ${p[1]}`).join(" ");

function drawLine(c: HTMLCanvasElement | null, a: Point, b: Point) {
  const g = c?.getContext("2d");
  if (!c || !g) return;
  const k = c.width / 100;
  g.strokeStyle = "#38bdf8";
  g.lineWidth = GAME.trace.inkWidth * k;
  g.lineCap = "round";
  g.lineJoin = "round";
  g.beginPath();
  g.moveTo(a[0] * k, a[1] * k);
  g.lineTo(b[0] * k, b[1] * k);
  g.stroke();
}

function redrawAll(c: HTMLCanvasElement | null, ink: Point[][]) {
  const g = c?.getContext("2d");
  if (!c || !g) return;
  g.clearRect(0, 0, c.width, c.height);
  for (const s of ink) {
    if (s.length === 1) drawLine(c, s[0], s[0]);
    for (let i = 1; i < s.length; i++) drawLine(c, s[i - 1], s[i]);
  }
}

export default function TraceBoard({
  strokes,
  itemId,
  stage,
  level,
  assist,
  locked,
  onAnswer,
}: {
  strokes: DefStroke[];
  itemId: string;
  stage: Stage;
  level: TraceLevel;
  assist: Assist;
  locked: boolean;
  onAnswer: (correct: boolean, note?: string) => void;
}) {
  const { allowFingerInWriting } = useSettings();
  const canvas = useRef<HTMLCanvasElement>(null);
  const ink = useRef<Point[][]>([]);
  const active = useRef<number | null>(null);
  const settle = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [mirrorHint, setMirrorHint] = useState(false);
  const [attemptKey, setAttemptKey] = useState(0);

  // Mistakes make the guide easier; "together" shows a demo of the right way.
  const shown: Stage = assist === "hint" || assist === "together" ? easier(stage) : stage;
  const showArrow = level === 2 || mirrorHint || assist !== "none";
  const demo = assist === "together";

  const clear = () => {
    ink.current = [];
    redrawAll(canvas.current, []);
  };

  // Size the canvas to its box at device resolution.
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const fit = () => {
      const r = c.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      c.width = Math.round(r.width * dpr);
      c.height = Math.round(r.height * dpr);
      redrawAll(c, ink.current);
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  useEffect(() => () => {
    if (settle.current) clearTimeout(settle.current);
  }, []);

  // A new attempt after a mistake starts on a clean board.
  useEffect(() => {
    if (assist === "none") return;
    ink.current = [];
    redrawAll(canvas.current, []);
  }, [assist, attemptKey]);

  function toBox(e: { clientX: number; clientY: number }): Point {
    const r = canvas.current!.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100];
  }

  function check() {
    if (locked || ink.current.length === 0) return;
    const res = checkTrace(strokes, ink.current, level, GAME.trace);
    track("trace_completed", {
      item_id: itemId,
      stage: shown,
      level,
      score: Math.round(res.score * 100) / 100,
      result: res.result,
    });
    // Writing gallery (S20): his own free writing, one sample per item per week.
    if (shown === "blank" && res.result !== "mirrored") {
      const t = now();
      const week = weekOf(dayOf(t));
      const strokes = ink.current.map((st) => st.map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]));
      putSample({ id: `${itemId}:${week}`, item: itemId, week, ts: t, strokes }).catch(() => undefined);
    }
    if (res.result === "mirrored") {
      // Not a success and not a regular mistake: explain, show the arrow, try again.
      setMirrorHint(true);
      getVoice().say("mirror");
      clear();
      return;
    }
    if (res.result !== "ok") setAttemptKey((k) => k + 1);
    onAnswer(res.result === "ok", res.result === "ok" && res.hint === "direction" ? "follow_arrow" : undefined);
  }

  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (locked || !canDraw(e.pointerType, allowFingerInWriting) || active.current !== null) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // pointer already gone; drawing still works without capture
    }
    active.current = e.pointerId;
    if (settle.current) clearTimeout(settle.current);
    const p = toBox(e);
    ink.current.push([p]);
    drawLine(canvas.current, p, p);
  };

  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (active.current !== e.pointerId) return;
    const s = ink.current[ink.current.length - 1];
    const events = e.nativeEvent.getCoalescedEvents?.() ?? [e.nativeEvent];
    for (const ev of events.length ? events : [e.nativeEvent]) {
      const p = toBox(ev);
      drawLine(canvas.current, s[s.length - 1], p);
      s.push(p);
    }
  };

  const up = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (active.current !== e.pointerId) return;
    active.current = null;
    settle.current = setTimeout(check, GAME.trace.settleMs);
  };

  return (
    <div className="relative aspect-square h-[78vh] rounded-3xl bg-white/95" data-testid="trace-board" data-stage={shown}>
      <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
        {shown === "ghost" &&
          strokes.map((s, i) => (
            <path key={i} d={pathD(s)} fill="none" stroke="#cbd5e1" strokeWidth={GAME.trace.inkWidth + 4} strokeLinecap="round" strokeLinejoin="round" />
          ))}
        {shown === "dots" &&
          strokes.map((s, i) => (
            <path key={i} d={pathD(s)} fill="none" stroke="#94a3b8" strokeWidth="3" strokeDasharray="0.1 6" strokeLinecap="round" strokeLinejoin="round" />
          ))}
        {shown !== "blank" && strokes.map((s, i) => <circle key={i} cx={s[0][0]} cy={s[0][1]} r="4" fill="#22c55e" />)}
        {showArrow &&
          strokes.map((s, i) => (
            <circle key={`a${i}-${attemptKey}`} r="3.2" fill="#f97316">
              <animateMotion dur="1.4s" begin={`${i * 1.5}s`} repeatCount={demo ? "indefinite" : "2"} path={pathD(s)} fill="freeze" />
            </circle>
          ))}
      </svg>
      <canvas
        ref={canvas}
        data-testid="trace-canvas"
        className="absolute inset-0 h-full w-full touch-none"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      />
    </div>
  );
}
