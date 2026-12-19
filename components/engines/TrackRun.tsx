"use client";
// Engine: speed track / maze (SPEC S6). Rani draws along the track with the pen and the hero runs
// after the pen. Off the track the hero slows down (never stops, never fails).
// Accuracy = share of drawing time spent inside the track.
import { useEffect, useMemo, useRef, useState } from "react";
import { GAME } from "@/config/game";
import type { TrackDef } from "@/config/tracks";
import { playSfx } from "@/lib/audio/sfx";
import { track as trackEvent } from "@/lib/events";
import { now } from "@/lib/time";
import { canDraw } from "@/lib/trace/plan";
import { chase, geo, pointAt, project, timeInside, type P, type Sample } from "@/lib/trace/track";
import { useSettings } from "../settings";
import Hero from "../Hero";

const W = 160;
const H = 100;
const d = (pts: readonly P[]) => pts.map((p, i) => `${i ? "L" : "M"}${p[0]} ${p[1]}`).join(" ");

export default function TrackRun({
  def,
  heroId,
  locked,
  onDone,
}: {
  def: TrackDef;
  heroId: string;
  locked: boolean;
  onDone: (accuracy: number) => void;
}) {
  const { allowFingerInWriting } = useSettings();
  const g = useMemo(() => geo(def.points), [def]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const samples = useRef<Sample[]>([]);
  const last = useRef<P | null>(null);
  const pointer = useRef<number | null>(null);
  const target = useRef(0);
  const penInside = useRef(true);
  const heroAlong = useRef(0);
  const started = useRef(0);
  const finished = useRef(false);
  const [heroPos, setHeroPos] = useState<P>(def.points[0]);
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);

  // Hero animation loop.
  useEffect(() => {
    let raf = 0;
    let prev = performance.now();
    const tick = (t: number) => {
      const dt = Math.min(64, t - prev);
      prev = t;
      const next = chase(heroAlong.current, target.current, penInside.current, dt, GAME.track.heroSpeed, GAME.track.slowFactor);
      if (next !== heroAlong.current) {
        heroAlong.current = next;
        setHeroPos(pointAt(g, next));
      }
      if (!finished.current && heroAlong.current >= g.length - 1.5) {
        finished.current = true;
        const acc = Math.round(timeInside(samples.current) * 100) / 100;
        trackEvent("track_completed", { track_id: String(def.id), accuracy: acc, duration_ms: Math.round(now() - started.current) });
        playSfx("win");
        doneRef.current(acc);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [g, def.id]);

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const r = c.getBoundingClientRect();
    c.width = Math.round(r.width * (window.devicePixelRatio || 1));
    c.height = Math.round(r.height * (window.devicePixelRatio || 1));
  }, []);

  const toBox = (e: { clientX: number; clientY: number }): P => {
    const r = canvas.current!.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H];
  };

  const ink = (a: P, b: P, inside: boolean) => {
    const c = canvas.current;
    const x = c?.getContext("2d");
    if (!c || !x) return;
    const k = c.width / W;
    x.strokeStyle = inside ? "#38bdf8" : "#fda4af";
    x.lineWidth = 2.2 * k;
    x.lineCap = "round";
    x.beginPath();
    x.moveTo(a[0] * k, a[1] * k);
    x.lineTo(b[0] * k, b[1] * k);
    x.stroke();
  };

  const feed = (p: P) => {
    const pr = project(g, p);
    const inside = pr.dist <= def.width / 2;
    penInside.current = inside;
    // The hero only follows forward progress near the track (no jumping across a spiral).
    if (pr.along > target.current && pr.along - target.current < def.width * 2.5) target.current = pr.along;
    samples.current.push({ t: now(), inside });
    if (last.current) ink(last.current, p, inside);
    last.current = p;
  };

  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (locked || finished.current || !canDraw(e.pointerType, allowFingerInWriting) || pointer.current !== null) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* synthetic */
    }
    pointer.current = e.pointerId;
    if (!started.current) started.current = now();
    last.current = null;
    feed(toBox(e));
  };
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (pointer.current !== e.pointerId) return;
    const evs = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const ev of evs.length ? evs : [e.nativeEvent]) feed(toBox(ev));
  };
  const up = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (pointer.current !== e.pointerId) return;
    pointer.current = null;
    last.current = null;
    penInside.current = true;
  };

  const start = def.points[0];
  const end = def.points[def.points.length - 1];
  return (
    <div className="relative aspect-[16/10] w-[calc(100vw-16rem)] max-w-[1100px] rounded-3xl bg-emerald-900/50" data-testid="track" data-track={def.id}>
      <svg viewBox={`0 0 ${W} ${H}`} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
        {[def.points, ...def.branches].map((pts, i) => (
          <path key={i} d={d(pts)} fill="none" stroke="#475569" strokeWidth={def.width} strokeLinecap="round" strokeLinejoin="round" />
        ))}
        <path d={d(def.points)} fill="none" stroke="#e2e8f0" strokeWidth="0.8" strokeDasharray="2 3" />
        <circle cx={start[0]} cy={start[1]} r="4" fill="#22c55e" />
        <text x={end[0]} y={end[1] + 3} fontSize="9" textAnchor="middle">🏁</text>
      </svg>
      <canvas
        ref={canvas}
        data-testid="track-canvas"
        className="absolute inset-0 h-full w-full touch-none"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      />
      <div
        className="pointer-events-none absolute"
        data-testid="track-hero"
        style={{ left: `${(heroPos[0] / W) * 100}%`, top: `${(heroPos[1] / H) * 100}%`, transform: "translate(-50%, -80%)" }}
      >
        <Hero heroId={heroId} size={44} />
      </div>
    </div>
  );
}
