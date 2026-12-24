"use client";
import { LetterGlyph } from "@/components/LetterGlyph";
// Sticker album: one sticker per known letter, gray silhouette until earned; golden stickers (SPEC S16).
import { useEffect } from "react";
import { say, sfx } from "@/lib/audio";
import { CONFIG } from "@/lib/config";
import { LETTER_BY_CH, lk } from "@/lib/content/letters";
import { rec } from "@/lib/game/state";
import { useGame } from "./GameContext";
import { BackButton } from "./Chrome";

export function Album() {
  const { state } = useGame();
  useEffect(() => { say("album_hi"); }, []);
  return (
    <div className="album-bg relative flex h-full w-full flex-col items-center justify-center gap-6 p-8" aria-label="album">
      <div className="absolute left-4 top-4"><BackButton to={{ name: "city" }} /></div>
      <div className="grid grid-cols-11 gap-3" dir="rtl">
        {CONFIG.letters.order.map((ch) => {
          const known = rec(state, ch).state === "known";
          const l = LETTER_BY_CH[ch];
          return (
            <button key={ch} type="button" aria-label={`sticker-${ch}`} data-known={known || undefined}
              onClick={() => { sfx.tap(); say(known ? [`${lk(ch)}_say`, `${lk(ch)}_like`] : "sticker_locked"); }}
              className={`flex h-[7.4vw] w-[7.4vw] flex-col items-center justify-center rounded-full shadow-lg ${known ? "bg-gradient-to-b from-yellow-200 to-amber-400 ring-4 ring-white" : "bg-slate-600/60"}`}>
              <span className={known ? "text-indigo-900" : "text-slate-400/60"}><LetterGlyph ch={ch} size="4.2vw" /></span>
              {known && <span className="text-[2vw] leading-none">{l.words[0].pic}</span>}
            </button>
          );
        })}
      </div>
      <div className="flex min-h-[14vh] flex-wrap items-center justify-center gap-3">
        {state.quizPassed.map((ch) => (
          <button key={`q-${ch}`} type="button" aria-label="quiz-sticker" onClick={() => { sfx.tap(); say(["sticker_quiz", `${lk(ch)}_say`]); }}
            className="relative flex h-[12vh] w-[12vh] items-center justify-center rounded-full bg-gradient-to-b from-sky-300 to-indigo-600 text-white shadow-lg ring-4 ring-yellow-200">
            <LetterGlyph ch={ch} size="7vh" /><span className="absolute -bottom-1 -left-1 text-[4vh]">🏆</span></button>
        ))}
        {state.goldenStickers.map((g) => {
          const ch = g.split(":")[1];
          return (
            <button key={g} type="button" aria-label="golden-sticker" onClick={() => say(["sticker_golden", `${lk(ch)}_say`])}
              className="flex h-[12vh] w-[12vh] items-center justify-center rounded-full bg-gradient-to-b from-yellow-300 to-orange-500 text-white shadow-lg ring-4 ring-yellow-100"><LetterGlyph ch={ch} size="7vh" /></button>
          );
        })}
      </div>
    </div>
  );
}
