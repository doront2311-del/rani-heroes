// Saved data shape on the tablet (SPEC S12) and its local migrations. Pure: no IndexedDB here.
// Rule: a migration may add or reshape fields but must never drop progress.
import { FREE_HERO } from "@/config/heroes";
import type { GameLevel } from "@/lib/learning";

export const SCHEMA_VERSION = 1;

export interface SavedSettings {
  voiceOnButtons: boolean;
  reduceMotion: boolean;
  allowFingerInWriting: boolean;
  muted: boolean;
  sessionMin: number;
}

/** Parent's manual overrides (S11): closed worlds, letters opened early or closed. */
export interface ParentOverrides {
  closedWorlds: string[];
  openLetters: string[];
  closedLetters: string[];
}

/** A word the parent added for a letter (S19). Spoken with device TTS until recorded. */
export interface CustomWord {
  id: string;
  letter: string;
  /** The word as typed (said by TTS). */
  say: string;
  /** Emoji, or a small JPEG data URL for a photo. */
  pic: string;
}

export interface HeroState {
  stars: number;
}

export interface SavedState {
  schema: number;
  coins: number;
  activeHero: string;
  heroes: Record<string, HeroState>;
  /** Shop item ids bought (heroes, gear, powers). */
  owned: string[];
  /** Gear slots worn, per hero. */
  equipped: Record<string, string[]>;
  settings: SavedSettings;
  /** Difficulty per "<world>:<game>". */
  gameLevels: Record<string, GameLevel>;
  /** Golden missions: the day they were picked and which worlds are done. */
  golden: { day: string; items: Record<string, string>; done: string[] };
  stickers: string[];
  /** Highest speed track finished (tracks open one after another). */
  trackCleared: number;
  lastWriteDay?: string;
  lastBackupAt?: number;
  /** Recent finished mission ids, so a mission is never credited twice. */
  creditedMissions: string[];
  parent: ParentOverrides;
  customWords: CustomWord[];
}

export const DEFAULT_SETTINGS: SavedSettings = {
  voiceOnButtons: true,
  reduceMotion: false,
  allowFingerInWriting: false,
  muted: false,
  sessionMin: 15,
};

export function defaultState(): SavedState {
  return {
    schema: SCHEMA_VERSION,
    coins: 0,
    activeHero: FREE_HERO,
    heroes: { [FREE_HERO]: { stars: 0 } },
    owned: [],
    equipped: {},
    settings: { ...DEFAULT_SETTINGS },
    gameLevels: {},
    golden: { day: "", items: {}, done: [] },
    stickers: [],
    trackCleared: 0,
    creditedMissions: [],
    parent: { closedWorlds: [], openLetters: [], closedLetters: [] },
    customWords: [],
  };
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Bring any stored state (older schema, partial, or missing) up to the current shape. */
export function migrate(raw: unknown): SavedState {
  const base = defaultState();
  if (!isObj(raw)) return base;
  const s = raw as Partial<SavedState>;
  // v0 → v1 would go here (none yet). Unknown future fields are kept as-is.
  const out: SavedState = {
    ...base,
    ...(s as object),
    schema: SCHEMA_VERSION,
    coins: typeof s.coins === "number" && s.coins >= 0 ? Math.floor(s.coins) : 0,
    heroes: { ...base.heroes, ...(isObj(s.heroes) ? s.heroes : {}) },
    owned: Array.isArray(s.owned) ? s.owned : [],
    equipped: isObj(s.equipped) ? (s.equipped as SavedState["equipped"]) : {},
    settings: { ...DEFAULT_SETTINGS, ...(isObj(s.settings) ? s.settings : {}) },
    gameLevels: isObj(s.gameLevels) ? (s.gameLevels as SavedState["gameLevels"]) : {},
    golden: isObj(s.golden) ? { ...base.golden, ...(s.golden as object) } : base.golden,
    stickers: Array.isArray(s.stickers) ? s.stickers : [],
    trackCleared: typeof s.trackCleared === "number" ? s.trackCleared : 0,
    creditedMissions: Array.isArray(s.creditedMissions) ? s.creditedMissions : [],
    parent: { ...base.parent, ...(isObj(s.parent) ? (s.parent as Partial<ParentOverrides>) : {}) },
    customWords: Array.isArray(s.customWords) ? s.customWords.filter((w) => isObj(w) && typeof w.letter === "string") : [],
  };
  if (!out.heroes[out.activeHero]) out.activeHero = FREE_HERO;
  return out;
}
