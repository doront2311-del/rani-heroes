"use client";
// Inside a world (SPEC 3.3): today's item is shown and spoken, then Rani picks a game icon.
import { useEffect } from "react";
import { EN_CATEGORIES } from "@/config/english";
import { V } from "@/config/voice";
import { getVoice } from "@/lib/audio";
import { GAME_ICONS, type AnyGame, type World } from "../games";
import ActiveHero from "../ActiveHero";
import HomeButton from "../ui/HomeButton";
import TapIcon from "../ui/TapIcon";

export function todayVoice(world: World, item: string): string[] {
  if (world === "letters") return ["today", V.letterName(item)];
  if (world === "numbers") return ["today", V.numSay(Number(item))];
  if (world === "english") return ["today", V.enCat(item)];
  if (world === "track") return [V.place("track")];
  return ["today"];
}

export default function WorldScreen({
  world,
  games,
  todayItem,
  golden = false,
  recommended,
  onPlay,
  onHome,
}: {
  world: World;
  /** Games offered this visit. */
  games: AnyGame[];
  todayItem: string;
  /** Today's item is the world's golden mission. */
  golden?: boolean;
  recommended?: string;
  onPlay: (g: AnyGame) => void;
  onHome: () => void;
}) {
  useEffect(() => {
    getVoice().say([...(golden ? ["golden"] : []), ...todayVoice(world, todayItem), "pick_game"]);
  }, [world, todayItem, golden]);

  return (
    <div className="relative flex h-full w-full items-center justify-around" data-testid="world" data-world={world}>
      <HomeButton onHome={onHome} />
      <ActiveHero size={170} />
      <button
        type="button"
        data-testid="today"
        data-golden={golden}
        className={`rounded-3xl px-6 text-[11rem] leading-none font-bold ${golden ? "anim-glow" : ""}`}
        onClick={() => getVoice().say(todayVoice(world, todayItem).slice(1))}
      >
        {world === "letters" || world === "numbers" ? todayItem : world === "english" ? (EN_CATEGORIES.find((c) => c.id === todayItem)?.pic ?? "") : ""}
      </button>
      <div className="grid grid-cols-2 gap-6">
        {games.map((g) => (
          <TapIcon key={g.id} voiceKey={V.game(g.id)} onEnter={() => onPlay(g)} glow={recommended === g.id} testId={`game-${g.id}`}>
            {GAME_ICONS[g.id]}
          </TapIcon>
        ))}
      </div>
    </div>
  );
}
