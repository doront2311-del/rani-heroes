"use client";
import { useEffect } from "react";
import { say } from "@/lib/audio";
import { CONFIG } from "@/lib/config";
import { visualStage } from "@/lib/economy";
import { heroLevel } from "@/lib/game/state";
import { useGame } from "./GameContext";
import { Coins, ParentGate } from "./Chrome";
import { Hero } from "./Hero";
import { LevelBar } from "./LevelBar";
import { TapTarget } from "./TapTarget";

/** The hero city: places to go, the hero in the middle (SPEC S1). */
export function City() {
  const { state, go, today, maybeAnnounceLast } = useGame();
  const golden = state.golden.letters;
  const goldenOpen = !!golden && !golden.done && golden.day === today();
  useEffect(() => { if (!maybeAnnounceLast(true)) say("city_hi"); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const stars = state.heroes[state.activeHero]?.stars ?? 0;
  return (
    <div className="city-bg relative h-full w-full">
      <div className="absolute left-4 top-4 z-10"><ParentGate /></div>
      <div className="absolute right-4 top-4 z-10"><Coins /></div>

      <div className="absolute inset-x-0 bottom-[6%] flex items-end justify-around px-10">
        <TapTarget label="place-letters" voice={goldenOpen ? ["place_letters", "golden"] : "place_letters"} onEnter={() => go({ name: "world" })} glow={goldenOpen}
          className="flex h-[62vh] w-[22vw] flex-col items-center justify-start rounded-t-[3rem] bg-gradient-to-b from-fuchsia-500 to-purple-800 pt-6 shadow-2xl ring-4 ring-white/30">
          <div className="text-[9vh] font-black text-white drop-shadow">א ב</div>
          <div className="mt-2 grid grid-cols-2 gap-3">{[0, 1, 2, 3].map((i) => <div key={i} className="h-10 w-10 rounded-md bg-yellow-200/80" />)}</div>
          {goldenOpen && <div className="mt-auto mb-4 text-6xl">🌟</div>}
        </TapTarget>

        <div className="flex flex-col items-center gap-3 pb-2">
          <Hero id={state.activeHero} worn={state.worn} stage={visualStage(heroLevel(state, state.activeHero), CONFIG.levels)} size={210} />
          <LevelBar stars={stars} />
        </div>

        <div className="flex flex-col items-center gap-6">
          <TapTarget label="place-shop" voice="place_shop" onEnter={() => go({ name: "shop" })}
            className="flex h-[30vh] w-[20vw] items-center justify-center rounded-3xl bg-gradient-to-b from-amber-400 to-orange-600 text-[12vh] shadow-2xl ring-4 ring-white/30">🛒</TapTarget>
          <TapTarget label="place-album" voice="place_album" onEnter={() => go({ name: "album" })}
            className="flex h-[24vh] w-[16vw] items-center justify-center rounded-3xl bg-gradient-to-b from-emerald-400 to-teal-700 text-[10vh] shadow-2xl ring-4 ring-white/30">📒</TapTarget>
        </div>
      </div>
    </div>
  );
}
