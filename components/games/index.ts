import type { GameId } from "@/config/voice";
import { count } from "./Count";
import { picQuiz } from "./PicQuiz";
import { traceLetter, traceNumber } from "./Trace";
import type { GameModule, World } from "./types";

export type { GameModule, World } from "./types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyGame = GameModule<any>;

/** Games available in each world, in icon order. Grows phase by phase. */
export const GAMES_BY_WORLD: Record<World, AnyGame[]> = {
  letters: [traceLetter, picQuiz],
  numbers: [traceNumber, count],
  english: [],
  track: [],
};

export const GAME_ICONS: Record<GameId, string> = {
  trace: "✏️", catch: "🏃", picquiz: "🖼️", puzzle: "🧩", board: "🔊", drag: "👆", memory: "🃏",
  count: "🔢", add: "➕", dots: "🔵", dice: "🎲", where: "🔎", track: "🛤️", maze: "🌀",
};
