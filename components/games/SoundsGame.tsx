"use client";
// E5 sound board: touch every picture of the letter and hear it, then find the ones the voice names (SPEC S3).
import { useEffect, useRef, useState } from "react";
import { LetterGlyph } from "@/components/LetterGlyph";
import { say, sfx } from "@/lib/audio";
import { CONFIG } from "@/lib/config";
import { LETTER_BY_CH, lk } from "@/lib/content/letters";
import { findOrder } from "@/lib/game/pick";
import type { GameProps } from "../Mission";
import { likeKey, mistake, sayThen, wordKey } from "./ladder";

export function SoundsGame({ item, onDone, onAnswer, cheer, setProgress }: GameProps) {
  const k = lk(item);
  const letter = LETTER_BY_CH[item];
  const [board] = useState(() => findOrder(letter.words.map((_, i) => i), CONFIG.sounds.pictures));
  const [targets] = useState(() => findOrder(board, CONFIG.sounds.finds));
  const [heard, setHeard] = useState<number[]>([]);
  const [find, setFind] = useState(-1); // -1: still listening; then the index in `targets`
  const [attempt, setAttempt] = useState(0);
  const [right, setRight] = useState(false);
  const [shake, setShake] = useState<number | null>(null);
  const firstTries = useRef(0);
  const moving = useRef(false);
  const total = board.length + targets.length;
  const target = find >= 0 ? targets[find] : null;
  const prompt = target === null ? ["sounds_go"] : ["sounds_find", wordKey(k, target)];

  useEffect(() => { setProgress(find < 0 ? heard.length : board.length + find, total); }, [heard, find, board, total, setProgress]);
  useEffect(() => { say(prompt); }, [find]); // eslint-disable-line react-hooks/exhaustive-deps

  function listen(w: number) {
    sfx.tap();
    const all = heard.includes(w) ? heard : [...heard, w];
    setHeard(all);
    const lines = [wordKey(k, w), likeKey(k, w)];
    if (all.length < board.length || moving.current) { say(lines); return; }
    moving.current = true;
    cheer();
    sayThen(lines, () => setFind(0));
  }

  function answer(w: number) {
    if (right) return;
    const a = attempt + 1;
    const ok = w === target;
    onAnswer(item, ok, a);
    if (!ok) {
      setAttempt(a);
      setShake(w);
      setTimeout(() => setShake(null), 500);
      mistake(a, prompt, [wordKey(k, w)]);
      return;
    }
    if (a === 1) firstTries.current++;
    setRight(true);
    cheer();
    sfx.coin();
    sfx.success();
    sayThen([wordKey(k, w), likeKey(k, w)], () => {
      if (find + 1 >= targets.length) return onDone({ accuracy: firstTries.current / targets.length, outcomes: [] });
      setRight(false);
      setAttempt(0);
      setFind(find + 1);
    });
  }

  return (
    <div className="flex h-full items-center justify-center gap-[4vw] pt-[6vh]" aria-label="sounds" data-find={find} data-target={target ?? undefined}>
      <div className="flex flex-col items-center gap-6">
        <button type="button" aria-label="letter" onClick={() => say([`${k}_say`, `${k}_sound`])}
          className="flex h-[36vh] w-[36vh] items-center justify-center rounded-[2rem] bg-white text-indigo-900 shadow-2xl active:scale-95"><LetterGlyph ch={item} size="28vh" /></button>
        <button type="button" aria-label="replay" onClick={() => say(prompt)}
          className="flex h-20 w-20 items-center justify-center rounded-full bg-white/25 text-4xl ring-4 ring-white/50 active:scale-95">🔊</button>
      </div>
      <div className="grid grid-cols-3 gap-[2.5vh]">
        {board.map((w) => {
          const on = find < 0 ? heard.includes(w) : right && w === target;
          return (
            <button key={w} type="button" aria-label={`sound-${w}`} data-heard={heard.includes(w) || undefined} onClick={() => (find < 0 ? listen(w) : answer(w))}
              className={`flex h-[30vh] w-[26vh] items-center justify-center rounded-3xl bg-white/90 text-[17vh] shadow-xl transition active:scale-95 ${on ? "ring-[8px] ring-green-400" : ""} ${shake === w ? "shake" : ""} ${attempt >= 2 && w === target && !right ? "golden-glow" : ""} ${attempt >= 3 && w !== target ? "opacity-30" : ""}`}>
              {letter.words[w].pic}
            </button>
          );
        })}
      </div>
    </div>
  );
}
