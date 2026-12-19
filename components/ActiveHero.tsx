"use client";
// The hero Rani plays with now, dressed in its gear, with its level look and owned powers.
import { lookTier, levelFromStars } from "@/lib/economy";
import { useGameData } from "./data";
import Hero, { type HeroMood } from "./Hero";

export default function ActiveHero({ mood, moodKey, size, heroId }: { mood?: HeroMood; moodKey?: number; size?: number; heroId?: string }) {
  const { state } = useGameData();
  const id = heroId ?? state.activeHero;
  const level = levelFromStars(state.heroes[id]?.stars ?? 0);
  return (
    <Hero
      heroId={id}
      items={state.equipped[id] ?? []}
      tier={lookTier(level)}
      powers={state.owned.filter((o) => o.startsWith("power_"))}
      mood={mood}
      moodKey={moodKey}
      size={size}
    />
  );
}
