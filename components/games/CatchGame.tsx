"use client";
import { LetterGlyph } from "@/components/LetterGlyph";
// E2 catch: bubbles with letters float up; tap the letter you heard (SPEC S3).
import { useEffect, useRef, useState } from "react";
import { say, sfx } from "@/lib/audio";
import { CONFIG } from "@/lib/config";
import { lk } from "@/lib/content/letters";
import type { ItemOutcome } from "@/lib/game/state";
import type { GameProps } from "../Mission";
import { mistake, praise, shuffle } from "./ladder";
import { distractorLetters, layout } from "@/lib/game/pick";

const COLORS = ["bg-sky-400", "bg-pink-400", "bg-amber-400", "bg-lime-400", "bg-violet-400"];

export function CatchGame({ item, level, onDone, onAnswer, cheer, setProgress, rounds }: GameProps) {
  const total = rounds ?? CONFIG.catch.itemsPerMission;
  const [n, setN] = useState(0);
  const [wave, setWave] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [popped, setPopped] = useState<number | null>(null);
  const [shake, setShake] = useState<number | null>(null);
  const firstTries = useRef(0);
  const outcomes = useRef<ItemOutcome[]>([]);
  const k = lk(item);
  const speed = CONFIG.catch.speedByLevel[level];

  const count = CONFIG.catch.bubblesByLevel[level];
  const makeRound = (avoidSlot: number | null, w: number) => {
    const letters = shuffle([item, ...distractorLetters(item, count - 1)]);
    const t = letters.indexOf(item);
    const pos = layout(count, t, avoidSlot);
    return {
      targetSlot: pos[t].slot,
      bubbles: letters.map((ch, i) => ({
        ch,
        right: 3 + pos[i].slot * (80 / count) + pos[i].jitter,
        // Each bubble starts at its own height, so the target is not always level with the others.
        delay: -(0.15 + pos[i].phase * 0.6) * speed,
        color: COLORS[(i + w) % COLORS.length],
      })),
    };
  };
  const [round, setRound] = useState(() => makeRound(null, 0));
  const bubbles = round.bubbles;

  useEffect(() => { setProgress(n, total); }, [n, total, setProgress]);
  useEffect(() => { say(`${k}_find`); }, [n, k]);

  function tap(i: number, ch: string) {
    if (popped !== null) return;
    const nextAttempt = attempt + 1;
    onAnswer(item, ch === item, nextAttempt);
    if (ch === item) {
      if (attempt === 0) firstTries.current++;
      outcomes.current.push({ kind: "recognition", item, firstTry: attempt === 0 });
      setPopped(i);
      sfx.coin();
      cheer();
      praise([`${k}_say`]);
      setTimeout(() => {
        setPopped(null);
        setAttempt(0);
        if (n + 1 >= total) onDone({ accuracy: firstTries.current / total, outcomes: outcomes.current });
        else { setN(n + 1); setWave((w) => w + 1); setRound((r) => makeRound(r.targetSlot, wave + 1)); }
      }, 1300);
      return;
    }
    setShake(i);
    setTimeout(() => setShake(null), 500);
    setAttempt(nextAttempt);
    mistake(nextAttempt, [`${k}_find`]);
  }

  return (
    <div className="relative h-full w-full overflow-hidden" data-target={item}>
      {bubbles.map((b, i) => {
        const hint = attempt >= 2 && b.ch === item;
        const faded = attempt >= 3 && b.ch !== item;
        return (
          <button key={`${wave}-${i}`} type="button" aria-label={`bubble-${b.ch}`} onClick={() => tap(i, b.ch)}
            className={`bubble absolute flex h-[21vh] w-[21vh] items-center justify-center rounded-full text-[13vh] font-black text-white shadow-xl ring-4 ring-white/60 ${b.color} ${popped === i ? "bubble-pop" : ""} ${shake === i ? "wiggle" : ""} ${hint ? "golden-glow" : ""} ${faded ? "opacity-30" : ""}`}
            style={{ right: `${b.right}%`, animationDuration: `${speed}s`, animationDelay: `${b.delay}s`, animationPlayState: popped !== null || attempt >= 3 ? "paused" : "running" }}>
            <LetterGlyph ch={b.ch} size="13vh" color="#fff" weight={13} />
          </button>
        );
      })}
    </div>
  );
}
