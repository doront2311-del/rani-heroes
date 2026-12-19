"use client";
// Level-up celebration (SPEC S17): bounce, stars, voice; a new look every few levels.
import { useEffect, useRef } from "react";
import { GAME } from "@/config/game";
import { lookTier } from "@/lib/economy";
import { getVoice } from "@/lib/audio";
import { playSfx } from "@/lib/audio/sfx";
import ActiveHero from "../ActiveHero";

export default function LevelUp({ level, onDone }: { level: number; onDone: () => void }) {
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);
  useEffect(() => {
    playSfx("win");
    const newLook = lookTier(level) > lookTier(level - 1);
    // Stay at least GAME.levels.celebrateMs even if another line cuts the voice short.
    const said = getVoice().say(newLook ? ["level_up", "new_look"] : ["level_up"], { interrupt: false });
    const min = new Promise((r) => setTimeout(r, GAME.levels.celebrateMs));
    void Promise.all([said, min]).then(() => done.current());
  }, [level]);
  return (
    <button type="button" onClick={onDone} data-testid="level-up" data-level={level} className="absolute inset-0 z-40 flex items-center justify-center gap-6 bg-slate-950/80">
      <span className="anim-pop text-8xl">⭐</span>
      <ActiveHero size={260} mood="cheer" />
      <span className="anim-pop text-8xl">⭐</span>
    </button>
  );
}
