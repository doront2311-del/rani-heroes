"use client";
// E6 drag: pull the picture to the letter it starts with (SPEC S3).
import { useEffect, useRef, useState } from "react";
import { LetterGlyph } from "@/components/LetterGlyph";
import { say, sfx } from "@/lib/audio";
import { CONFIG } from "@/lib/config";
import { LETTER_BY_CH, lk } from "@/lib/content/letters";
import { dragRounds } from "@/lib/game/pick";
import type { ItemOutcome } from "@/lib/game/state";
import type { GameProps } from "../Mission";
import { likeKey, mistake, sayThen, wordKey } from "./ladder";
import { useDrag } from "./useDrag";

export function DragGame({ item, level, onDone, onAnswer, cheer, setProgress }: GameProps) {
  const total = CONFIG.drag.itemsPerMission;
  const [rounds] = useState(() => dragRounds(item, (ch) => LETTER_BY_CH[ch].words.length, total, CONFIG.drag.ownPictures, CONFIG.drag.choicesByLevel[level]));
  const [n, setN] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [right, setRight] = useState(false);
  const [wrong, setWrong] = useState<string | null>(null);
  const firstTries = useRef(0);
  const outcomes = useRef<ItemOutcome[]>([]);
  const box = useRef<HTMLDivElement>(null);
  const { pic, letters } = rounds[n];
  const k = lk(pic.ch);
  const picture = LETTER_BY_CH[pic.ch].words[pic.word].pic;
  const name = wordKey(k, pic.word);
  const prompt = [name, "drag_go"];
  const size = letters.length > 3 ? 25 : 32; // vh; four letters fit next to the hero

  useEffect(() => { setProgress(n, total); }, [n, total, setProgress]);
  useEffect(() => { say(prompt); }, [n]); // eslint-disable-line react-hooks/exhaustive-deps

  /** The letter the picture was dropped on, or close to. */
  function letterAt(x: number, y: number): string | null {
    let best: string | null = null;
    let bd: number = CONFIG.drag.snapPx;
    for (const el of box.current!.querySelectorAll<HTMLElement>("[data-basket]")) {
      const r = el.getBoundingClientRect();
      const d = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
      if (d < bd) { bd = d; best = el.dataset.basket!; }
    }
    return best;
  }

  const { bind, styleOf } = useDrag({
    onTap: () => { sfx.tap(); say(right ? name : prompt); },
    onDrop: (_, at) => {
      if (right) return;
      const ch = letterAt(at.x, at.y);
      if (!ch) { sfx.whoosh(); say(name); return; }
      const a = attempt + 1;
      const ok = ch === pic.ch;
      onAnswer(pic.ch, ok, a);
      if (!ok) {
        setAttempt(a);
        setWrong(ch);
        setTimeout(() => setWrong(null), 500);
        mistake(a, prompt, [name]);
        return;
      }
      if (a === 1) firstTries.current++;
      // Only today's letter counts for mastery; the other letters are not being taught now.
      if (ch === item) outcomes.current.push({ kind: "recognition", item, firstTry: a === 1 });
      setRight(true);
      cheer();
      sfx.coin();
      sfx.success();
      sayThen([name, likeKey(k, pic.word)], () => {
        if (n + 1 >= total) return onDone({ accuracy: firstTries.current / total, outcomes: outcomes.current });
        setRight(false);
        setAttempt(0);
        setN(n + 1);
      });
    },
  });

  return (
    <div ref={box} className="flex h-full flex-col items-center justify-center gap-[9vh] pt-[6vh]" aria-label="drag" data-round={n} data-answer={pic.ch}>
      <div className="flex gap-[3vw]">
        {letters.map((ch) => {
          const hint = attempt >= 2 && ch === pic.ch && !right;
          const got = right && ch === pic.ch;
          return (
            <button key={`${n}-${ch}`} type="button" aria-label={`basket-${ch}`} data-basket={ch} style={{ width: `${size}vh`, height: `${size}vh` }} onClick={() => { sfx.tap(); say([`${lk(ch)}_say`, `${lk(ch)}_sound`]); }}
              className={`relative flex items-center justify-center rounded-[2rem] bg-white text-indigo-900 shadow-xl transition ${got ? "scale-105 ring-[10px] ring-green-400" : "ring-4 ring-white/50"} ${wrong === ch ? "shake" : ""} ${hint ? "golden-glow" : ""} ${attempt >= 3 && ch !== pic.ch ? "opacity-30" : ""}`}>
              <LetterGlyph ch={ch} size={`${size * 0.75}vh`} />
              {got && <span className="star-pop absolute -bottom-[5vh] text-[12vh] leading-none">{picture}</span>}
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-6">
        <div key={n} {...bind(0)} style={styleOf(0)} aria-label="drag-picture"
          className={`relative flex h-[27vh] w-[27vh] cursor-grab items-center justify-center rounded-3xl bg-white/90 text-[18vh] shadow-2xl ring-8 ring-yellow-300 ${right ? "invisible" : ""}`}>{picture}</div>
        <button type="button" aria-label="replay" onClick={() => say(prompt)}
          className="flex h-20 w-20 items-center justify-center rounded-full bg-white/25 text-4xl ring-4 ring-white/50 active:scale-95">🔊</button>
      </div>
    </div>
  );
}
