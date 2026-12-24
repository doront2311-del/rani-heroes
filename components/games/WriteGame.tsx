"use client";
// E1 writing: pen-only tracing in 3 stages, voice in the background (SPEC S2, S3, S15).
import { useEffect, useRef, useState } from "react";
import { say, sfx } from "@/lib/audio";
import { CONFIG } from "@/lib/config";
import { LETTER_BY_CH, lk, type Pt } from "@/lib/content/letters";
import { checkTrace, resample, type TraceCheck } from "@/lib/trace";
import { logEvent } from "@/lib/storage";
import type { ItemOutcome } from "@/lib/game/state";
import { useGame } from "../GameContext";
import type { GameProps } from "../Mission";
import { writeWords } from "@/lib/game/pick";
import { likeKey, mistake, praise, wordKey } from "./ladder";

type Stage = "dots" | "faint" | "blank";
const QUALITY = [1, 0.7, 0.4, 0.2]; // by attempt number of the first success

export function WriteGame({ item, level, onDone, onAnswer, cheer, setProgress, rounds, blank }: GameProps) {
  const { state } = useGame();
  const letter = LETTER_BY_CH[item];
  const k = lk(item);
  const reps = rounds ?? CONFIG.letters.writeReps;
  const [rep, setRep] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [showDemo, setShowDemo] = useState(false);
  const [arrows, setArrows] = useState(level === 2 && !blank);
  const [flash, setFlash] = useState<"ok" | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const ink = useRef<Pt[][]>([]);
  const activePointer = useRef<number | null>(null);
  const idle = useRef<ReturnType<typeof setTimeout> | null>(null);
  const qualities = useRef<number[]>([]);
  const outcomes = useRef<ItemOutcome[]>([]);
  const penNagAt = useRef(0);
  const dirHintSaid = useRef(false);
  const busy = useRef(false);

  const stage: Stage = blank ? "blank" : attempt >= 2 ? "faint" : CONFIG.trace.stagesByLevel[level][rep] ?? "faint";
  // A different picture each round; round 1 keeps the word in the recorded "_intro" line.
  const [words] = useState(() => writeWords(letter.words.length));
  const wi = words[rep % words.length];
  const word = letter.words[wi];

  useEffect(() => { setProgress(rep, reps); }, [rep, reps, setProgress]);

  // Each round: name, sound and a different example word (its name, then "X, like Y"), playing while he writes.
  const roundLines = (r: number) => {
    const i = words[r % words.length];
    return r === 0 ? [`${k}_intro`, `${k}_sound`] : [`${k}_say`, `${k}_sound`, wordKey(k, i), likeKey(k, i)];
  };
  useEffect(() => { say(roundLines(rep)); }, [rep, k]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const c = canvas.current!;
    const resize = () => {
      const r = c.getBoundingClientRect();
      c.width = r.width * devicePixelRatio;
      c.height = r.height * devicePixelRatio;
      redraw();
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  function redraw() {
    const c = canvas.current;
    if (!c) return;
    const g = c.getContext("2d")!;
    const s = c.width / 100;
    g.clearRect(0, 0, c.width, c.height);
    g.lineCap = "round";
    g.lineJoin = "round";
    g.strokeStyle = "#1d4ed8";
    g.lineWidth = 6 * s;
    for (const line of ink.current) {
      g.beginPath();
      line.forEach(([x, y], i) => (i ? g.lineTo(x * s, y * s) : g.moveTo(x * s, y * s)));
      if (line.length === 1) g.lineTo(line[0][0] * s + 0.1, line[0][1] * s);
      g.stroke();
    }
  }

  function toBox(e: PointerEvent | React.PointerEvent): Pt {
    const r = canvas.current!.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100];
  }

  const allowed = (type: string) => type === "pen" || type === "mouse" || (type === "touch" && state.settings.allowFingerInWriting);

  function down(e: React.PointerEvent) {
    if (busy.current) return;
    if (!allowed(e.pointerType)) {
      if (Date.now() - penNagAt.current > 6000) { penNagAt.current = Date.now(); say("use_pen"); }
      return;
    }
    if (activePointer.current !== null) return;
    activePointer.current = e.pointerId;
    canvas.current!.setPointerCapture(e.pointerId);
    if (idle.current) clearTimeout(idle.current);
    ink.current.push([toBox(e)]);
    redraw();
  }

  function move(e: React.PointerEvent) {
    if (e.pointerId !== activePointer.current) return;
    const line = ink.current[ink.current.length - 1];
    const evs = (e.nativeEvent as PointerEvent).getCoalescedEvents?.() ?? [e.nativeEvent];
    for (const ev of evs) line.push(toBox(ev));
    redraw();
  }

  function up(e: React.PointerEvent) {
    if (e.pointerId !== activePointer.current) return;
    activePointer.current = null;
    if (idle.current) clearTimeout(idle.current);
    idle.current = setTimeout(check, CONFIG.trace.idleCheckMs);
  }

  function inkLength() {
    return ink.current.reduce((s, l) => s + resample(l, 2).length * 2, 0);
  }

  function clearInk() {
    ink.current = [];
    redraw();
  }

  function check() {
    if (inkLength() < 12) return; // a dot or an accidental touch: wait for real writing
    const o = {
      level,
      tolerance: CONFIG.trace.tolerance[level - 1],
      minCoverage: CONFIG.trace.minCoverage[level - 1],
      minPrecision: CONFIG.trace.minPrecision,
      minStrokeCoverage: CONFIG.trace.minStrokeCoverage,
      mirrorMargin: CONFIG.trace.mirrorMargin,
      // Without a guide the size and place are his: compare the shape only.
      scaleFree: stage === "blank",
      minInkSize: CONFIG.trace.minInkSize,
    };
    const r: TraceCheck = checkTrace(letter.strokes, ink.current, o);
    logEvent("trace_completed", { item_id: item, stage, level, score: Math.round(r.score * 100) / 100, result: r.result });
    onAnswer(item, r.result === "ok", attempt + 1);
    if (r.result === "ok") {
      busy.current = true;
      qualities.current.push(QUALITY[Math.min(attempt, 3)]);
      outcomes.current.push({ kind: "writing", item, ok: attempt === 0, unaidedLevel3: level === 3 && stage === "blank" && attempt === 0 });
      setFlash("ok");
      cheer();
      if (r.directionHint && !dirHintSaid.current) { dirHintSaid.current = true; setArrows(true); sfx.success(); say("direction_hint"); }
      else praise();
      setTimeout(() => {
        setFlash(null);
        clearInk();
        busy.current = false;
        setShowDemo(false);
        setAttempt(0);
        if (rep + 1 >= reps) {
          const acc = qualities.current.reduce((a, b) => a + b, 0) / reps;
          onDone({ accuracy: acc, outcomes: outcomes.current });
        } else setRep(rep + 1);
      }, 1500);
      return;
    }
    const next = attempt + 1;
    if (next >= 4) {
      // After doing it together, move on: no one gets stuck on a letter.
      qualities.current.push(QUALITY[3]);
      outcomes.current.push({ kind: "writing", item, ok: false, unaidedLevel3: false });
      clearInk();
      setAttempt(0);
      setShowDemo(false);
      if (rep + 1 >= reps) onDone({ accuracy: qualities.current.reduce((a, b) => a + b, 0) / reps, outcomes: outcomes.current });
      else setRep(rep + 1);
      return;
    }
    if (r.result === "mirrored") { sfx.soft(); say("mirror_hint"); setArrows(true); }
    else mistake(next);
    setAttempt(next);
    if (next >= 2) setShowDemo(true);
    setTimeout(clearInk, 700);
  }

  return (
    <div className="flex h-full items-center justify-center gap-[3vw]" data-stage={stage} data-rep={rep}>
      <div className="flex flex-col items-center gap-3">
        <button type="button" aria-label="word-picture" onClick={() => say([wordKey(k, wi), likeKey(k, wi)])}
          className="flex h-[22vh] w-[22vh] items-center justify-center rounded-3xl bg-white/90 text-[15vh] shadow-xl active:scale-95">{word.pic}</button>
        <button type="button" aria-label="replay" onClick={() => say(roundLines(rep))}
          className="flex h-20 w-20 items-center justify-center rounded-full bg-white/25 text-4xl ring-4 ring-white/50 active:scale-95">🔊</button>
        <button type="button" aria-label="clear" onClick={() => { clearInk(); if (idle.current) clearTimeout(idle.current); sfx.whoosh(); say("erase"); }}
          className="flex h-20 w-20 items-center justify-center rounded-full bg-white/25 text-4xl ring-4 ring-white/50 active:scale-95">🧽</button>
      </div>
      <div ref={box} className={`relative aspect-square h-[82vh] rounded-[2rem] bg-white shadow-2xl ${flash === "ok" ? "ring-[10px] ring-green-400" : "ring-4 ring-white/50"}`}>
        <Guide strokes={letter.strokes} stage={stage} arrows={arrows} demo={showDemo} />
        <canvas ref={canvas} aria-label="writing-pad" className="absolute inset-0 h-full w-full touch-none"
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
      </div>
    </div>
  );
}

function Guide({ strokes, stage, arrows, demo }: { strokes: Pt[][]; stage: Stage; arrows: boolean; demo: boolean }) {
  const d = strokes.map((l) => "M" + l.map(([x, y]) => `${x} ${y}`).join(" L")).join(" ");
  return (
    <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 h-full w-full">
      {stage === "faint" && <path d={d} stroke="#c7d2fe" strokeWidth="12" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
      {stage === "dots" && <>
        <path d={d} stroke="#eef2ff" strokeWidth="12" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        {strokes.flatMap((l, si) => resample(l, 7).map(([x, y], i) => <circle key={`${si}-${i}`} cx={x} cy={y} r="1.8" fill="#818cf8" />))}
      </>}
      {stage !== "blank" && strokes.map((l, i) => <circle key={i} cx={l[0][0]} cy={l[0][1]} r="3.6" fill={i === 0 ? "#22c55e" : "#facc15"} stroke="#fff" strokeWidth="1" />)}
      {stage === "blank" && <circle cx={strokes[0][0][0]} cy={strokes[0][0][1]} r="2.6" fill="#22c55e" opacity="0.7" />}
      {arrows && strokes.map((l, i) => {
        const [a, b] = [l[0], l[1]];
        const ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
        return <g key={`a${i}`} transform={`translate(${a[0]} ${a[1]}) rotate(${ang})`}><path d="M5 0 L13 0 M9 -4 L13 0 L9 4" stroke="#f97316" strokeWidth="2.2" fill="none" strokeLinecap="round" /></g>;
      })}
      {demo && <path d={d} stroke="#f97316" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" pathLength={100} className="demo-stroke" />}
    </svg>
  );
}
