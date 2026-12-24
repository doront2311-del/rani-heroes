"use client";
// E4 puzzle: build the letter from its pieces (SPEC S3).
import { useEffect, useRef, useState } from "react";
import { say, sfx } from "@/lib/audio";
import { CONFIG } from "@/lib/config";
import { LETTER_BY_CH, lk, type Pt } from "@/lib/content/letters";
import { distractorLetters, writeWords } from "@/lib/game/pick";
import { bounds, cutLetter, distractorPieces, dropPiece } from "@/lib/game/puzzle";
import type { GameProps } from "../Mission";
import { likeKey, mistake, sayThen, shuffle, wordKey } from "./ladder";
import { useDrag } from "./useDrag";

const BOARD_VH = 56;
const CELL_VH = 19; // a piece waits small in its cell, and grows to real size when picked up
const COLORS = ["#2563eb", "#db2777", "#ea580c", "#16a34a", "#7c3aed", "#0891b2"];
const PAD = 8; // room for the round line ends
const path = (l: Pt[]) => "M" + l.map(([x, y]) => `${x} ${y}`).join(" L");

type Piece = { pts: Pt[]; own: boolean; color: string };

function makeRound(item: string, level: 1 | 2 | 3) {
  const c = CONFIG.puzzle;
  const slots = cutLetter(LETTER_BY_CH[item].strokes, c.piecesByLevel[level], c.minPiece);
  const others = distractorLetters(item, CONFIG.letters.order.length - 1).map((ch) => LETTER_BY_CH[ch].strokes);
  const extra = distractorPieces(slots, others, c.distractorsByLevel[level], c.minPiece, c.differTol);
  const all = [...slots.map((pts) => ({ pts, own: true })), ...extra.map((pts) => ({ pts, own: false }))];
  const pieces: Piece[] = shuffle(all.map((p, i) => ({ ...p, color: COLORS[i % COLORS.length] })));
  return { slots, pieces };
}

export function PuzzleGame({ item, level, onDone, onAnswer, cheer, setProgress }: GameProps) {
  const k = lk(item);
  const letter = LETTER_BY_CH[item];
  const total = CONFIG.puzzle.itemsPerMission;
  const [n, setN] = useState(0);
  const [round, setRound] = useState(() => makeRound(item, level));
  const [words] = useState(() => writeWords(letter.words.length));
  const [placed, setPlaced] = useState<Record<number, number>>({}); // slot → piece
  const [misses, setMisses] = useState(0);
  const [shake, setShake] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const clean = useRef(0);
  const board = useRef<HTMLDivElement>(null);
  const wi = words[n % words.length];
  const { slots, pieces } = round;
  const prompt = ["puzzle_go", `${k}_say`];

  useEffect(() => { setProgress(n, total); }, [n, total, setProgress]);
  useEffect(() => { say(n === 0 ? prompt : `${k}_again`); }, [n]); // eslint-disable-line react-hooks/exhaustive-deps

  const { bind, styleOf, dragging } = useDrag({
    onTap: (i) => {
      if (done) return;
      // A tap only wiggles the piece and says again what to do.
      sfx.tap();
      setShake(i);
      setTimeout(() => setShake(null), 500);
      say("puzzle_go");
    },
    onDrop: (i, at) => {
      if (done) return;
      const r = board.current!.getBoundingClientRect();
      const p: Pt = [((at.x - r.left) / r.width) * 100, ((at.y - r.top) / r.height) * 100];
      const filled = Object.keys(placed).map(Number);
      const drop = dropPiece(pieces[i].pts, p, slots, filled, CONFIG.puzzle.snap, CONFIG.puzzle.sameTol);
      if (drop.kind === "none") { sfx.whoosh(); return; } // not near any place: it glides back
      onAnswer(item, drop.kind === "fit", misses + 1);
      if (drop.kind === "wrong") {
        const m = misses + 1;
        setMisses(m);
        setShake(i);
        setTimeout(() => setShake(null), 500);
        mistake(m, ["puzzle_go"]);
        return;
      }
      const next = { ...placed, [drop.slot]: i };
      setPlaced(next);
      sfx.coin();
      if (Object.keys(next).length < slots.length) return;
      if (misses === 0) clean.current++;
      setDone(true);
      cheer();
      sfx.success();
      sayThen([`${k}_say`, wordKey(k, wi), likeKey(k, wi)], () => {
        if (n + 1 >= total) return onDone({ accuracy: clean.current / total, outcomes: [] });
        setDone(false);
        setPlaced({});
        setMisses(0);
        setRound(makeRound(item, level));
        setN(n + 1);
      });
    },
  });

  const used = Object.values(placed);
  // After two misses the next piece and its place both glow.
  const hintSlot = misses >= 2 ? slots.findIndex((_, s) => !(s in placed)) : -1;
  const hintPiece = hintSlot < 0 ? -1 : pieces.findIndex((p) => p.pts === slots[hintSlot]);
  const glowPiece = used.includes(hintPiece) ? -1 : hintPiece;

  return (
    <div className="flex h-full items-center justify-center gap-[3vw]" aria-label="puzzle" data-round={n}>
      <div className="flex w-[18vh] flex-col items-center gap-4">
        {done
          ? <button type="button" aria-label="word-picture" onClick={() => say(wordKey(k, wi))}
              className="star-pop flex h-[18vh] w-[18vh] items-center justify-center rounded-3xl bg-white/90 text-[12vh] shadow-xl">{letter.words[wi].pic}</button>
          : <button type="button" aria-label="replay" onClick={() => say(prompt)}
              className="flex h-20 w-20 items-center justify-center rounded-full bg-white/25 text-4xl ring-4 ring-white/50 active:scale-95">🔊</button>}
      </div>
      <div className={`rounded-[2rem] bg-white p-[3vh] shadow-2xl ${done ? "ring-[10px] ring-green-400" : "ring-4 ring-white/50"}`}>
        <div ref={board} aria-label="puzzle-board" style={{ width: `${BOARD_VH}vh`, height: `${BOARD_VH}vh` }}>
          <svg viewBox="0 0 100 100" className="h-full w-full overflow-visible" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            {slots.map((s, i) => {
              if (i in placed) return null;
              const tint = level === 1 ? pieces.find((p) => p.pts === s)!.color : "#64748b";
              return (
                <g key={i} aria-label="slot">
                  <path d={path(s)} stroke={i === hintSlot ? "#facc15" : tint} strokeOpacity={i === hintSlot ? 0.9 : 0.25} strokeWidth="12" />
                  <path d={path(s)} stroke="#fff" strokeWidth="7" />
                </g>
              );
            })}
            {slots.map((s, i) => i in placed && <path key={i} data-placed d={path(s)} stroke={done ? "#312e81" : pieces[placed[i]].color} strokeWidth="11" />)}
          </svg>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-[2vh]">
        {pieces.map((p, i) => {
          const b = bounds(p.pts);
          const u = BOARD_VH / 100;
          const w = (b.w + 2 * PAD) * u, h = (b.h + 2 * PAD) * u;
          const small = Math.min(1, (CELL_VH - 2) / Math.max(w, h));
          const gone = used.includes(i) || (done && !p.own);
          return (
            <div key={`${n}-${i}`} {...bind(i)} style={{ ...styleOf(i), width: `${CELL_VH}vh`, height: `${CELL_VH}vh` }}
              aria-label={p.own ? "piece" : "piece-extra"} data-slot={p.own ? slots.indexOf(p.pts) : undefined}
              className={`relative flex cursor-grab items-center justify-center rounded-2xl ${dragging === i ? "" : "bg-white/10"} ${gone ? "invisible" : ""} ${i === glowPiece ? "golden-glow" : ""} ${misses >= 3 && !p.own ? "opacity-30" : ""}`}>
              <span className={`absolute inset-0 ${shake === i ? "shake" : ""}`}><svg className="absolute left-1/2 top-1/2 max-w-none" viewBox={`${b.x - PAD} ${b.y - PAD} ${b.w + 2 * PAD} ${b.h + 2 * PAD}`}
                style={{ width: `${w}vh`, height: `${h}vh`, transform: `translate(-50%, -50%) scale(${dragging === i ? 1 : small})` }} aria-hidden>
                <path d={path(p.pts)} stroke="#fff" strokeWidth="14" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                <path d={path(p.pts)} stroke={p.color} strokeWidth="11" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg></span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
