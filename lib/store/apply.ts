// Pure: what a finished mission changes in saved data. The caller writes the result in one transaction.
import { GAME } from "@/config/game";
import { coinsFor, missionStars } from "@/lib/economy";
import {
  applyPractice, itemId, newProgress, nextLevel, START_LEVEL,
  type ItemKind, type ItemProgress, type LearningConfig, type MasteryChange,
} from "@/lib/learning";
import type { ItemOutcome } from "@/lib/mission";
import { stickerId } from "@/lib/session";
import type { ResultRecord } from "./db";
import type { SavedState } from "./schema";

export interface FinishedMission {
  missionId: string;
  world: string;
  /** Today's item the mission was about (sticker + golden check). */
  todayItem: string;
  game: string;
  level: number;
  golden: boolean;
  accuracy: number;
  stars: number;
  outcomes: ItemOutcome[];
  ts: number;
  day: string;
}

const KIND: Record<string, ItemKind | undefined> = { letters: "letter", numbers: "number", english: "en" };
const KEEP_CREDITED = 50;

export function applyMission(
  state: SavedState,
  progress: Readonly<Record<string, ItemProgress>>,
  m: FinishedMission,
  makeId: () => string,
): {
  state: SavedState;
  progress: ItemProgress[];
  results: ResultRecord[];
  changes: MasteryChange[];
  credited: boolean;
  newStickers: string[];
  goldenDone: boolean;
} {
  // Idempotent: a mission is credited once, whatever the caller does.
  if (state.creditedMissions.includes(m.missionId)) {
    return { state, progress: [], results: [], changes: [], credited: false, newStickers: [], goldenDone: false };
  }
  const kind = KIND[m.world];
  const touched: Record<string, ItemProgress> = {};
  const changes: MasteryChange[] = [];
  const results: ResultRecord[] = m.outcomes.map((o) => ({
    id: makeId(),
    ts: m.ts,
    day: m.day,
    mission_id: m.missionId,
    world: m.world,
    game: m.game,
    item: o.item ?? "",
    skill: o.skill ?? "recog",
    first_try: o.firstTry,
    wrong: o.wrong,
    level: m.level,
    unaided: !!o.unaided,
  }));

  if (kind) {
    for (const o of m.outcomes) {
      if (!o.item || o.skill === "none") continue;
      const id = itemId(m.world, o.item);
      // Letters and numbers open in order (S10): a distractor or a random number in a round
      // practices an item only if it was already introduced; it never opens a new one.
      if ((m.world === "letters" || m.world === "numbers") && o.item !== m.todayItem && (progress[id]?.state ?? "new") === "new") continue;
      const prev = touched[id] ?? progress[id] ?? newProgress(id, kind);
      const out = applyPractice(prev, { date: m.day, skill: o.skill ?? "recog", firstTry: o.firstTry, unaided: o.unaided });
      touched[id] = out.progress;
      if (out.change) changes.push(out.change);
    }
  }

  const levelKey = `${m.world}:${m.game}`;
  // Addition moves from pictures to digits by its own accuracy bar (SPEC S4).
  const lcfg: LearningConfig = m.game === "add" ? { ...GAME, difficulty: { ...GAME.difficulty, goodAt: GAME.math.unlockDigitsAtAccuracy } } : GAME;
  const coins = coinsFor(m.stars, m.golden);
  const hero = state.activeHero;
  const wrote = m.outcomes.some((o) => o.skill === "write");
  const goldenDone = m.golden && !state.golden.done.includes(m.world);
  const earned = [stickerId(m.world, m.todayItem), ...(goldenDone ? [stickerId(m.world, m.todayItem, true)] : [])];
  const newStickers = m.todayItem ? earned.filter((x) => !state.stickers.includes(x)) : [];
  const next: SavedState = {
    ...state,
    coins: state.coins + coins,
    heroes: { ...state.heroes, [hero]: { ...state.heroes[hero], stars: (state.heroes[hero]?.stars ?? 0) + missionStars(m.stars, m.golden) } },
    gameLevels: { ...state.gameLevels, [levelKey]: nextLevel(state.gameLevels[levelKey] ?? START_LEVEL, m.accuracy, lcfg) },
    lastWriteDay: wrote ? m.day : state.lastWriteDay,
    trackCleared:
      m.world === "track" && (m.game === "track" || m.game === "maze")
        ? // Tracks open one after another: only the next track (or maze) in line moves the mark.
          Number(m.outcomes[0]?.item) === state.trackCleared + 1
          ? state.trackCleared + 1
          : state.trackCleared
        : state.trackCleared,
    stickers: [...state.stickers, ...newStickers],
    golden: goldenDone ? { ...state.golden, done: [...state.golden.done, m.world] } : state.golden,
    creditedMissions: [...state.creditedMissions, m.missionId].slice(-KEEP_CREDITED),
  };
  return { state: next, progress: Object.values(touched), results, changes, credited: true, newStickers, goldenDone };
}

/** Session-end bonus stars for the active hero (SPEC S17), once per session. */
export function applySessionEnd(state: SavedState, sessionId: string): { state: SavedState; bonus: number } {
  const key = `session:${sessionId}`;
  if (state.creditedMissions.includes(key)) return { state, bonus: 0 };
  const hero = state.activeHero;
  const bonus = GAME.stars.sessionBonus;
  return {
    bonus,
    state: {
      ...state,
      heroes: { ...state.heroes, [hero]: { ...state.heroes[hero], stars: (state.heroes[hero]?.stars ?? 0) + bonus } },
      creditedMissions: [...state.creditedMissions, key].slice(-KEEP_CREDITED),
    },
  };
}
