"use client";
// Shared mission frame: hero companion, home (long press), result → reward (SPEC S1 mission flow).
import { useEffect, useRef, useState } from "react";
import { logEvent } from "@/lib/storage";
import { applyMission, type GameId, type ItemOutcome, type MissionResult } from "@/lib/game/state";
import { CONFIG } from "@/lib/config";
import { visualStage } from "@/lib/economy";
import { heroLevel } from "@/lib/game/state";
import { useGame } from "./GameContext";
import { BackButton } from "./Chrome";
import { Hero } from "./Hero";
import { LevelBar } from "./LevelBar";
import { WriteGame } from "./games/WriteGame";
import { CatchGame } from "./games/CatchGame";
import { PictureGame } from "./games/PictureGame";
import { MemoryGame } from "./games/MemoryGame";
import { PuzzleGame } from "./games/PuzzleGame";
import { SoundsGame } from "./games/SoundsGame";
import { DragGame } from "./games/DragGame";

export type GameProps = {
  item: string;
  level: 1 | 2 | 3;
  onAnswer: (itemId: string, correct: boolean, attempt: number) => void;
  onDone: (r: { accuracy: number; outcomes: ItemOutcome[] }) => void;
  cheer: () => void;
  setProgress: (done: number, total: number) => void;
  /** Level quiz: fewer rounds than a normal mission. */
  rounds?: number;
  /** Level quiz writing: a blank page, no dots, no faint letter, no arrows. */
  blank?: boolean;
};

export function Mission({ game, item, golden }: { game: GameId; item: string; golden: boolean }) {
  const { state, update, go, setSession, today } = useGame();
  const [missionId] = useState(() => crypto.randomUUID());
  const id = useRef(missionId);
  const [startedAtMs] = useState(() => Date.now());
  const startedAt = useRef(startedAtMs);
  const itemsDone = useRef(0);
  const finished = useRef(false);
  const left = useRef(false); // he went back: a late timer must not open the reward screen
  const lastAnswerAt = useRef(startedAtMs);
  const level = state.difficulty[game]?.level ?? 1;
  const [mood, setMood] = useState<"stand" | "cheer">("stand");
  const [progress, setProgressState] = useState<[number, number]>([0, 1]);

  useEffect(() => { left.current = false; return () => { left.current = true; }; }, []);
  useEffect(() => {
    logEvent("mission_started", { mission_id: missionId, world: "letters", game, item_id: item, level, golden });
    return () => {
      if (!finished.current) logEvent("mission_abandoned", { mission_id: missionId, items_done: itemsDone.current });
    };
  }, [missionId, game, item, level, golden]);

  const props: GameProps = {
    item,
    level,
    cheer: () => { setMood("cheer"); setTimeout(() => setMood("stand"), 1200); },
    setProgress: (d, t) => { itemsDone.current = d; /* same numbers → no new render, or games would loop */ setProgressState((p) => (p[0] === d && p[1] === t ? p : [d, t])); },
    onAnswer: (itemId, correct, attempt) => {
      const now = Date.now();
      logEvent("item_answered", { mission_id: id.current, item_id: itemId, correct, attempt, ms: now - lastAnswerAt.current });
      lastAnswerAt.current = now;
    },
    onDone: ({ accuracy, outcomes }) => {
      if (finished.current || left.current) return;
      finished.current = true;
      const mission: MissionResult = { world: "letters", game, item, accuracy, golden, outcomes };
      const applied = applyMission(state, mission, today());
      const next = { ...applied.state, lastWriteDay: game === "write" ? today() : applied.state.lastWriteDay };
      update(() => next);
      logEvent("mission_finished", { mission_id: id.current, stars: applied.reward.stars, coins: applied.reward.coins, duration_s: Math.round((Date.now() - startedAt.current) / 1000) });
      for (const c of applied.masteryChanges) logEvent("mastery_changed", { item_id: c.item, from: c.from, to: c.to });
      if (golden) logEvent("golden_completed", { world: "letters", item_id: item });
      if (applied.levelAfter > applied.levelBefore) logEvent("level_up", { hero_id: state.activeHero, level: applied.levelAfter });
      setSession((s) => ({ ...s, missions: s.missions + 1, coins: s.coins + applied.reward.coins, practiced: [...s.practiced, item] }));
      go({ name: "reward", applied: { ...applied, state: next }, mission });
    },
  };

  const stars = state.heroes[state.activeHero]?.stars ?? 0;
  return (
    <div className="mission-bg relative flex h-full w-full">
      <div className="absolute left-4 top-4 z-20"><BackButton to={{ name: "world" }} /></div>
      <div className="absolute inset-x-0 top-4 z-10 flex justify-center gap-3" aria-label="mission-progress">
        {Array.from({ length: progress[1] }, (_, i) => (
          <span key={i} className={`h-5 w-5 rounded-full ${i < progress[0] ? "bg-yellow-300" : "bg-white/25"}`} />
        ))}
      </div>
      <div className="min-w-0 flex-1">
        {game === "write" && <WriteGame {...props} />}
        {game === "catch" && <CatchGame {...props} />}
        {game === "picture" && <PictureGame {...props} />}
        {game === "memory" && <MemoryGame {...props} />}
        {game === "puzzle" && <PuzzleGame {...props} />}
        {game === "sounds" && <SoundsGame {...props} />}
        {game === "drag" && <DragGame {...props} />}
      </div>
      <aside className="flex w-[17vw] shrink-0 flex-col items-center justify-end gap-3 pb-6">
        <Hero id={state.activeHero} worn={state.worn} stage={visualStage(heroLevel(state, state.activeHero), CONFIG.levels)} size={150} pose={mood} />
        <LevelBar stars={stars} width={170} />
      </aside>
    </div>
  );
}
