// The saved game, and pure updates to it. Persisted on the tablet only (lib/storage.ts).
import { CONFIG } from "../config.ts";
import { HERO_ROSTER, SHOP_BY_ID, type HeroId } from "../content/heroes.ts";
import { buy, levelFromStars, missionReward, type MissionReward } from "../economy/index.ts";
import {
  newDifficulty, newRecord, nextDifficulty, recordRecognition, recordWriting, weakestOpen,
  type Difficulty, type ItemRecord, type LearningRules,
} from "../learning/index.ts";

export type World = "letters";
export type GameId = "write" | "catch" | "picture" | "memory" | "puzzle" | "sounds" | "drag";

export type Settings = {
  softLimitMin: 15 | 20 | 25;
  allowFingerInWriting: boolean;
  buttonVoice: boolean;
  reduceMotion: boolean;
  closedLetters: string[];
};

export type GameEvent = { id: string; at: string; name: string; props: Record<string, string | number | boolean | null> };

export type GameState = {
  version: 1;
  coins: number;
  heroes: Partial<Record<HeroId, { stars: number }>>; // owned heroes and their own stars
  activeHero: HeroId;
  owned: string[]; // shop item ids, including "hero:<id>"
  worn: string[];
  letters: Record<string, ItemRecord>;
  difficulty: Partial<Record<GameId, Difficulty>>;
  golden: Partial<Record<World, { day: string; item: string; done: boolean }>>;
  goldenStickers: string[]; // "<day>:<item>"
  quizPassed: string[]; // letters with a passed level quiz (✓ and a sticker)
  settings: Settings;
  extendMin: number; // extra minutes granted for the current day
  extendDay: string | null;
  lastWriteDay: string | null;
};

export function initialState(): GameState {
  const first = HERO_ROSTER[0];
  return {
    version: 1,
    coins: 0,
    heroes: { [first]: { stars: 0 } },
    activeHero: first,
    owned: [`hero:${first}`],
    worn: [],
    letters: {},
    difficulty: {},
    golden: {},
    goldenStickers: [],
    quizPassed: [],
    settings: { softLimitMin: CONFIG.session.softLimitMin, allowFingerInWriting: CONFIG.input.allowFingerInWriting, buttonVoice: true, reduceMotion: false, closedLetters: [] },
    extendMin: 0,
    extendDay: null,
    lastWriteDay: null,
  };
}

export const LETTER_RULES: LearningRules = { daysRequired: CONFIG.mastery.daysRequired, needsWriting: true, reviewIntervalsDays: CONFIG.review.intervalsDays };

export const heroLevel = (s: GameState, id: HeroId) => levelFromStars(s.heroes[id]?.stars ?? 0, CONFIG.levels);
export const maxHeroLevel = (s: GameState) => Math.max(1, ...Object.keys(s.heroes).map((id) => heroLevel(s, id as HeroId)));
export const knownLetters = (s: GameState) => Object.values(s.letters).filter((r) => r.state === "known").length;
export const rec = (s: GameState, ch: string) => s.letters[ch] ?? newRecord();

/** Today's golden item for a world: kept until done; a new day picks the weakest open item. */
export function ensureGolden(s: GameState, today: string): GameState {
  const g = s.golden.letters;
  if (g && (g.day === today || !g.done)) return g.day === today ? s : { ...s, golden: { ...s.golden, letters: { ...g, day: today } } };
  const item = weakestOpen(CONFIG.letters.order, s.letters, CONFIG.letters.maxPracticing, s.settings.closedLetters);
  return { ...s, golden: { ...s.golden, letters: { day: today, item, done: false } } };
}

export type ItemOutcome =
  | { kind: "recognition"; item: string; firstTry: boolean }
  | { kind: "writing"; item: string; ok: boolean; unaidedLevel3: boolean };

export type MissionResult = {
  world: World;
  game: GameId | "quiz";
  item: string;
  accuracy: number;
  golden: boolean;
  outcomes: ItemOutcome[];
};

export type MissionApplied = {
  state: GameState;
  reward: MissionReward;
  levelBefore: number;
  levelAfter: number;
  masteryChanges: { item: string; from: string; to: string }[];
};

export function applyMission(s: GameState, m: MissionResult, today: string): MissionApplied {
  const reward = missionReward(m.accuracy, m.golden, CONFIG.stars, CONFIG.economy.coinsByStars, CONFIG.golden.coinMultiplier);
  const letters = { ...s.letters };
  const before: Record<string, string> = {};
  for (const o of m.outcomes) {
    const r = letters[o.item] ?? newRecord();
    before[o.item] ??= r.state;
    letters[o.item] = o.kind === "recognition"
      ? recordRecognition(r, o.firstTry, LETTER_RULES, today)
      : recordWriting(r, o.ok, o.unaidedLevel3, LETTER_RULES, today);
  }
  const masteryChanges = Object.entries(before)
    .filter(([id, from]) => letters[id].state !== from)
    .map(([id, from]) => ({ item: id, from, to: letters[id].state }));
  const hero = s.activeHero;
  const levelBefore = heroLevel(s, hero);
  const heroes = { ...s.heroes, [hero]: { stars: (s.heroes[hero]?.stars ?? 0) + reward.heroStars } };
  const difficulty = m.game === "quiz" ? s.difficulty : { ...s.difficulty, [m.game]: nextDifficulty(s.difficulty[m.game] ?? newDifficulty(), m.accuracy, CONFIG.difficulty) };
  let golden = s.golden;
  let goldenStickers = s.goldenStickers;
  if (m.golden && s.golden[m.world]) {
    const g = s.golden[m.world]!;
    golden = { ...golden, [m.world]: { ...g, done: true } };
    goldenStickers = [...goldenStickers, `${g.day}:${g.item}`];
  }
  const state: GameState = { ...s, coins: s.coins + reward.coins, heroes, letters, difficulty, golden, goldenStickers };
  return { state, reward, levelBefore, levelAfter: heroLevel(state, hero), masteryChanges };
}

/** Session bonus stars go to the active hero. */
export function applySessionBonus(s: GameState): { state: GameState; levelBefore: number; levelAfter: number } {
  const hero = s.activeHero;
  const levelBefore = heroLevel(s, hero);
  const state = { ...s, heroes: { ...s.heroes, [hero]: { stars: (s.heroes[hero]?.stars ?? 0) + CONFIG.stars.sessionBonus } } };
  return { state, levelBefore, levelAfter: heroLevel(state, hero) };
}

export function applyBuy(s: GameState, itemId: string) {
  const item = SHOP_BY_ID[itemId];
  if (!item) return { state: s, result: { ok: false as const, reason: "locked" as const } };
  const result = buy(item, { coins: s.coins, owned: s.owned, maxHeroLevel: maxHeroLevel(s), knownLetters: knownLetters(s) });
  if (!result.ok) return { state: s, result };
  let state: GameState = { ...s, coins: result.coins, owned: result.owned };
  if (item.kind === "hero") {
    const id = item.id.slice(5) as HeroId;
    state = { ...state, heroes: { ...state.heroes, [id]: { stars: 0 } } };
  }
  return { state, result };
}

/** Put an owned item on, or take it off. Putting one on takes off the other item of its category. */
export function toggleWear(s: GameState, itemId: string): GameState {
  if (!s.owned.includes(itemId)) return s;
  if (s.worn.includes(itemId)) return { ...s, worn: s.worn.filter((w) => w !== itemId) };
  const cat = SHOP_BY_ID[itemId]?.cat;
  return { ...s, worn: [...s.worn.filter((w) => !cat || SHOP_BY_ID[w]?.cat !== cat), itemId] };
}

export function selectHero(s: GameState, id: HeroId): GameState {
  return s.heroes[id] ? { ...s, activeHero: id } : s;
}
