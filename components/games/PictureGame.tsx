"use client";
import { LetterGlyph } from "@/components/LetterGlyph";
// E3: which picture starts with the letter? (SPEC S3)
import { useEffect, useMemo, useRef, useState } from "react";
import { say, sfx } from "@/lib/audio";
import { CONFIG } from "@/lib/config";
import { LETTERS, LETTER_BY_CH, lk } from "@/lib/content/letters";
import type { ItemOutcome } from "@/lib/game/state";
import type { GameProps } from "../Mission";
import { likeKey, randInt, sayThen, shuffle, wordKey } from "./ladder";

export function PictureGame({ item, level, onDone, onAnswer, cheer, setProgress, rounds }: GameProps) {
  const letter = LETTER_BY_CH[item];
  const k = lk(item);
  const total = Math.min(rounds ?? CONFIG.picture.itemsPerMission, letter.words.length);
  const order = useMemo(() => shuffle(letter.words.map((_, i) => i)).slice(0, total), [letter, total]);
  const [n, setN] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [right, setRight] = useState(false);
  const firstTries = useRef(0);
  const outcomes = useRef<ItemOutcome[]>([]);
  const wi = order[n];

  const choices = useMemo(() => {
    const others = shuffle(LETTERS.filter((l) => l.ch !== item)).slice(0, CONFIG.picture.choicesByLevel[level] - 1)
      .map((l) => { const j = randInt(l.words.length); return { ch: l.ch, pic: l.words[j].pic, key: wordKey(lk(l.ch), j) }; });
    return shuffle([{ ch: item, pic: letter.words[wi].pic, key: wordKey(k, wi) }, ...others]);
  }, [item, level, letter, wi, k]);

  useEffect(() => { setProgress(n, total); }, [n, total, setProgress]);
  useEffect(() => { say(`${k}_like_q`); }, [n, k]);

  function tap(c: { ch: string; key: string }) {
    if (right) return;
    const a = attempt + 1;
    onAnswer(item, c.ch === item, a);
    if (c.ch === item) {
      if (attempt === 0) firstTries.current++;
      outcomes.current.push({ kind: "recognition", item, firstTry: attempt === 0 });
      setRight(true);
      cheer();
      sfx.coin();
      sfx.success();
      // The picture's name first, then "X, like <word>!".
      sayThen([wordKey(k, wi), likeKey(k, wi)], () => {
        setRight(false);
        setAttempt(0);
        if (n + 1 >= total) onDone({ accuracy: firstTries.current / total, outcomes: outcomes.current });
        else setN(n + 1);
      });
      return;
    }
    setAttempt(a);
    // Name the picture he chose, then the gentle help, as one sequence so nothing is cut off.
    sfx.soft();
    say([c.key, a <= 1 ? "try_again" : a === 2 ? "hint" : "together", `${k}_like_q`]);
  }

  return (
    <div className="flex h-full flex-col items-center justify-center gap-[5vh]" aria-label="picture-game" data-round={n}>
      <button type="button" aria-label="letter" onClick={() => say([`${k}_say`, `${k}_sound`])}
        className="flex h-[30vh] w-[30vh] items-center justify-center rounded-3xl bg-white text-indigo-900 shadow-xl"><LetterGlyph ch={letter.ch} size="24vh" /></button>
      <div className="flex gap-[3vw]">
        {choices.map((c, i) => {
          const hint = attempt >= 2 && c.ch === item;
          const faded = attempt >= 3 && c.ch !== item;
          return (
            <button key={`${n}-${i}`} type="button" aria-label={`pic-${c.ch}`} onClick={() => tap(c)}
              className={`flex h-[28vh] w-[28vh] items-center justify-center rounded-3xl bg-white/90 text-[18vh] shadow-xl transition ${right && c.ch === item ? "ring-[10px] ring-green-400 scale-110" : ""} ${hint ? "golden-glow" : ""} ${faded ? "opacity-30" : ""}`}>
              {c.pic}
            </button>
          );
        })}
      </div>
    </div>
  );
}
