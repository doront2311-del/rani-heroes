"use client";
import { createContext, useContext } from "react";
import type { GameId, GameState, MissionResult } from "@/lib/game/state";
import type { MissionApplied } from "@/lib/game/state";

export type Screen =
  | { name: "boot" }
  | { name: "intro" }
  | { name: "city" }
  | { name: "world" }
  | { name: "mission"; game: GameId; item: string; golden: boolean }
  | { name: "reward"; applied: MissionApplied; mission: MissionResult; quiz?: { passed: boolean } }
  | { name: "quizPick" }
  | { name: "quiz"; item: string }
  | { name: "summary" }
  | { name: "bye" }
  | { name: "shop" }
  | { name: "album" }
  | { name: "parent" };

export type Session = {
  id: string;
  activeSec: number;
  missions: number;
  coins: number;
  practiced: string[];
  /** Missions done when "one more mission" was announced; the next finished mission ends the session. */
  missionsAtAnnounce: number | null;
};

export type Ctx = {
  state: GameState;
  update: (fn: (s: GameState) => GameState) => void;
  go: (s: Screen) => void;
  session: Session;
  setSession: (fn: (s: Session) => Session) => void;
  today: () => string;
  /** Soft limit reached and not yet announced: announce now (says the line). */
  maybeAnnounceLast: (sayIt: boolean) => boolean;
};

export const sessionOver = (s: Session) => s.missionsAtAnnounce !== null && s.missions > s.missionsAtAnnounce;

export const GameCtx = createContext<Ctx | null>(null);
export function useGame() {
  const c = useContext(GameCtx);
  if (!c) throw new Error("useGame outside Game");
  return c;
}
