"use client";
import { LetterGlyph } from "@/components/LetterGlyph";
// E2 catch: bubbles with letters float up; tap the letter you heard (SPEC S3).
import { useEffect, useMemo, useRef, useState } from "react";
import { say, sfx } from "@/lib/audio";
import { CONFIG } from "@/lib/config";
import { lk } from "@/lib/content/letters";
import type { ItemOutcome } from "@/lib/game/state";
import type { GameProps } from "../Mission";
import { mistake, praise, rand, shuffle } from "./ladder";

const COLORS = ["bg-sky-400", "bg-pink-400", "bg-amber-400", "bg-lime-400", "bg-violet-400"];

export function distractorLetters(item: string, n: number): string[] {
  const order: readonly string[] = CONFIG.letters.order;
  const i = order.indexOf(item);
  // Nearby letters in the learning order first: those are the ones he is learning now.
  const near = order.filter((c) => c !== item).sort((a, b) => Math.abs(order.indexOf(a) - i) - Math.abs(order.indexOf(b) - i));
  return shuffle(near.slice(0, n + 2)).slice(0, n);
}

export function CatchGame({ item, level, onDone, onAnswer, cheer, setProgress }: GameProps) {
  const total = CONFIG.catch.itemsPerMission;
  const [n, setN] = useState(0);
  const [wave, setWave] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [popped, setPopped] = useState<number | null>(null);
  const [shake, setShake] = useState<number | null>(null);
  const firstTries = useRef(0);
  const outcomes = useRef<ItemOutcome[]>([]);
  const k = lk(item);
  const speed = CONFIG.catch.speedByLevel[level];

  const bubbles = useMemo(() => {
    const letters = shuffle([item, ...distractorLetters(item, level === 1 ? 2 : 3)]);
    return letters.map((ch, i) => ({ ch, col: i, delay: -(0.35 + rand() * 0.25) * CONFIG.catch.speedByLevel[level] + i * 0.4, color: COLORS[(i + wave) % COLORS.length] }));
  }, [item, level, wave]);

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
        else { setN(n + 1); setWave((w) => w + 1); }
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
            className={`bubble absolute flex h-[24vh] w-[24vh] items-center justify-center rounded-full text-[15vh] font-black text-white shadow-xl ring-4 ring-white/60 ${b.color} ${popped === i ? "bubble-pop" : ""} ${shake === i ? "wiggle" : ""} ${hint ? "golden-glow" : ""} ${faded ? "opacity-30" : ""}`}
            style={{ right: `${6 + b.col * (88 / bubbles.length)}%`, animationDuration: `${speed}s`, animationDelay: `${b.delay}s`, animationPlayState: popped !== null || attempt >= 3 ? "paused" : "running" }}>
            <LetterGlyph ch={b.ch} size="15vh" color="#fff" weight={13} />
          </button>
        );
      })}
    </div>
  );
}
