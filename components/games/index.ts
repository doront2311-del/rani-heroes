import type { GameId } from "@/config/voice";
import type { SavedState } from "@/lib/store/schema";
import { count } from "./Count";
import { boardLetter, catchLetter, dragLetter, memoryLetter, puzzleLetter } from "./LetterGames";
import { addition, catchNumber, diceRace, dotsNumbers } from "./NumberGames";
import { boardEnglish, catchEnglish, memoryEnglish, whereEnglish } from "./EnglishGames";
import { picQuiz } from "./PicQuiz";
import { traceLetter, traceNumber } from "./Trace";
import { dotsShapes, mazeGame, trackGame } from "./TrackGames";
import type { GameModule, World } from "./types";

export type { GameModule, World } from "./types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyGame = GameModule<any>;

/** Games available in each world, in icon order. Grows phase by phase. */
export const GAMES_BY_WORLD: Record<World, AnyGame[]> = {
  letters: [traceLetter, catchLetter, picQuiz, puzzleLetter, boardLetter, dragLetter, memoryLetter],
  numbers: [traceNumber, count, catchNumber, addition, dotsNumbers, diceRace],
  english: [boardEnglish, whereEnglish, catchEnglish, memoryEnglish],
  track: [trackGame, mazeGame, dotsShapes],
};

export const GAME_ICONS: Record<GameId, string> = {
  trace: "✏️", catch: "🏃", picquiz: "🖼️", puzzle: "🧩", board: "🔊", drag: "👆", memory: "🃏",
  count: "🔢", add: "➕", dots: "🔵", dice: "🎲", where: "🔎", track: "🛤️", maze: "🌀",
};

/**
 * Icons offered on one visit (SPEC 3.1: 3–4): writing first when the world has it, then a rotating pick.
 * `?allgames` in the URL shows every game (tests and the parent's preview).
 */
export function gamesForVisit(world: World, state: SavedState, rand: () => number, count: number, all = false): AnyGame[] {
  const list = all ? GAMES_BY_WORLD[world] : GAMES_BY_WORLD[world].filter((g) => g.available?.(state) ?? true);
  if (all || list.length <= count) return list;
  const [first, ...rest] = list;
  const others = [...rest];
  for (let i = others.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [others[i], others[j]] = [others[j], others[i]];
  }
  return first.id === "trace" ? [first, ...others.slice(0, count - 1)] : [first, ...others].slice(0, count);
}
