"use client";
import { LetterGlyph } from "@/components/LetterGlyph";
import { useEffect, useMemo } from "react";
import { say } from "@/lib/audio";
import { CONFIG } from "@/lib/config";
import { LETTER_BY_CH, lk } from "@/lib/content/letters";
import { pickItem } from "@/lib/learning";
import type { GameId } from "@/lib/game/state";
import { useGame } from "./GameContext";
import { BackButton, Coins } from "./Chrome";
import { TapTarget } from "./TapTarget";

const GAMES: { id: GameId; icon: string; voice: string; color: string }[] = [
  { id: "write", icon: "✏️", voice: "game_write", color: "from-sky-400 to-blue-700" },
  { id: "catch", icon: "🫧", voice: "game_catch", color: "from-cyan-300 to-teal-600" },
  { id: "picture", icon: "🖼️", voice: "game_picture", color: "from-lime-300 to-green-700" },
  { id: "memory", icon: "🃏", voice: "game_memory", color: "from-rose-300 to-pink-700" },
  { id: "puzzle", icon: "🧩", voice: "game_puzzle", color: "from-violet-300 to-purple-700" },
  { id: "drag", icon: "👉", voice: "game_drag", color: "from-orange-300 to-red-600" },
  { id: "sounds", icon: "🎵", voice: "game_sounds", color: "from-emerald-300 to-emerald-700" },
];
const TILE = "relative flex h-[24vh] w-[24vh] items-center justify-center rounded-3xl bg-gradient-to-b text-[12vh] shadow-xl ring-4 ring-white/40";

/** Inside the letters world: the app picks the letter, Rani picks the game (SPEC S3, S10). */
export function LettersWorld() {
  const { state, go, today, session, maybeAnnounceLast } = useGame();
  const golden = state.golden.letters;
  const goldenOpen = !!golden && !golden.done && golden.day === today();
  const last = session.practiced[session.practiced.length - 1];
  const item = useMemo(
    () => (goldenOpen ? golden!.item : pickItem(CONFIG.letters.order, state.letters, today(), CONFIG.letters.maxPracticing, last, state.settings.closedLetters)),
    // Pick once per visit to the world.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const letter = LETTER_BY_CH[item];
  const k = lk(item);
  useEffect(() => {
    const last = maybeAnnounceLast(false);
    say([...(last ? ["last_mission"] : []), `${k}_today`, ...(goldenOpen ? ["golden"] : [])]);
  }, [k, goldenOpen]); // eslint-disable-line react-hooks/exhaustive-deps
  const recommendWrite = state.lastWriteDay !== today();

  return (
    <div className="world-bg relative flex h-full w-full items-center justify-center gap-[5vw] px-10">
      <div className="absolute right-4 top-4"><Coins /></div>
      <div className="absolute left-4 top-4"><BackButton to={{ name: "city" }} /></div>

      <button type="button" aria-label="today-letter" onClick={() => say([`${k}_say`, `${k}_sound`])}
        className={`flex h-[52vh] w-[52vh] items-center justify-center rounded-[3rem] bg-white text-indigo-900 shadow-2xl ${goldenOpen ? "golden-glow" : ""}`}
        data-letter={item}>
        <LetterGlyph ch={letter.ch} size="40vh" />
      </button>

      <div className="grid grid-cols-3 gap-5">
        {GAMES.map((g) => (
          <TapTarget key={g.id} label={`game-${g.id}`} voice={g.voice} glow={goldenOpen}
            onEnter={() => go({ name: "mission", game: g.id, item, golden: goldenOpen })}
            className={`${TILE} ${g.color}`}>
            {g.icon}
            {g.id === "write" && recommendWrite && <span className="absolute -right-3 -top-3 rounded-full bg-yellow-300 px-3 py-1 text-4xl shadow">⭐</span>}
          </TapTarget>
        ))}
        <TapTarget label="game-quiz" voice="game_quiz" onEnter={() => go({ name: "quizPick" })} className={`${TILE} from-yellow-300 to-amber-600`}>🏆</TapTarget>
      </div>
    </div>
  );
}
