"use client";
// Level-up celebration (SPEC S17): bounce, stars, voice; a new look every few levels.
import { useEffect } from "react";
import { lookTier } from "@/lib/economy";
import { getVoice } from "@/lib/audio";
import { playSfx } from "@/lib/audio/sfx";
import ActiveHero from "../ActiveHero";

export default function LevelUp({ level, onDone }: { level: number; onDone: () => void }) {
  useEffect(() => {
    playSfx("win");
    const newLook = lookTier(level) > lookTier(level - 1);
    void getVoice()
      .say(newLook ? ["level_up", "new_look"] : ["level_up"], { interrupt: false })
      .then(onDone);
  }, [level, onDone]);
  return (
    <button type="button" onClick={onDone} data-testid="level-up" data-level={level} className="absolute inset-0 z-40 flex items-center justify-center gap-6 bg-slate-950/80">
      <span className="anim-pop text-8xl">⭐</span>
      <ActiveHero size={260} mood="cheer" />
      <span className="anim-pop text-8xl">⭐</span>
    </button>
  );
}
