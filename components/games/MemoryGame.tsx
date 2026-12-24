"use client";
import { LetterGlyph } from "@/components/LetterGlyph";
// E7 memory: pairs of a letter and its picture (SPEC S3).
import { useEffect, useMemo, useRef, useState } from "react";
import { say, sfx } from "@/lib/audio";
import { CONFIG } from "@/lib/config";
import { LETTER_BY_CH, lk } from "@/lib/content/letters";
import type { GameProps } from "../Mission";
import { distractorLetters } from "@/lib/game/pick";
import { likeKey, randInt, shuffle, wordKey } from "./ladder";

type Card = { id: number; ch: string; face: "letter" | "pic"; word: number };

export function MemoryGame({ item, level, onDone, onAnswer, cheer, setProgress }: GameProps) {
  const pairs = CONFIG.memory.pairsByLevel[level];
  const cards = useMemo<Card[]>(() => {
    const letters = [item, ...distractorLetters(item, pairs - 1)];
    return shuffle(letters.flatMap((ch, i) => {
      const word = randInt(LETTER_BY_CH[ch].words.length);
      return [{ id: i * 2, ch, word, face: "letter" as const }, { id: i * 2 + 1, ch, word, face: "pic" as const }];
    }));
  }, [item, pairs]);
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const tries = useRef(0);

  useEffect(() => { say("memory_go"); }, []);
  useEffect(() => { setProgress(matched.length, pairs); }, [matched, pairs, setProgress]);

  function flip(c: Card) {
    if (open.length >= 2 || open.includes(c.id) || matched.includes(c.ch)) return;
    sfx.tap();
    const k = lk(c.ch);
    say(c.face === "letter" ? `${k}_say` : wordKey(k, c.word));
    const next = [...open, c.id];
    setOpen(next);
    if (next.length < 2) return;
    tries.current++;
    const [a, b] = next.map((id) => cards.find((x) => x.id === id)!);
    const ok = a.ch === b.ch;
    onAnswer(a.ch, ok, tries.current);
    if (ok) {
      setTimeout(() => {
        sfx.coin();
        cheer();
        say(likeKey(k, c.word));
        const m = [...matched, a.ch];
        setMatched(m);
        setOpen([]);
        if (m.length >= pairs) setTimeout(() => onDone({ accuracy: Math.min(1, pairs / tries.current + 0.25), outcomes: [] }), 1600);
      }, 700);
    } else {
      setTimeout(() => { sfx.soft(); setOpen([]); }, 1400);
    }
  }

  const cols = cards.length <= 6 ? 3 : cards.length <= 8 ? 4 : 5;
  return (
    <div className="flex h-full items-center justify-center">
      <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {cards.map((c) => {
          const up = open.includes(c.id) || matched.includes(c.ch);
          const l = LETTER_BY_CH[c.ch];
          return (
            <button key={c.id} type="button" aria-label={`card-${c.face}-${c.ch}`} onClick={() => flip(c)}
              className={`flex h-[26vh] w-[20vh] items-center justify-center rounded-2xl text-[14vh] font-black shadow-xl transition ${up ? "bg-white text-indigo-900" : "bg-gradient-to-b from-indigo-400 to-indigo-700 text-white/30"} ${matched.includes(c.ch) ? "ring-4 ring-green-400" : ""}`}>
              {up ? (c.face === "letter" ? <LetterGlyph ch={l.ch} size="15vh" /> : l.words[c.word].pic) : "⚡"}
            </button>
          );
        })}
      </div>
    </div>
  );
}
