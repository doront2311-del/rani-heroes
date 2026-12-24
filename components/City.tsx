"use client";
import { useEffect, useState } from "react";
import { say, sfx } from "@/lib/audio";
import { CONFIG } from "@/lib/config";
import { visualStage } from "@/lib/economy";
import { heroLevel, maxHeroLevel, selectHero } from "@/lib/game/state";
import { HERO_ROSTER, SHOP_BY_ID } from "@/lib/content/heroes";
import { useGame } from "./GameContext";
import { Coins, ParentGate } from "./Chrome";
import { Hero } from "./Hero";
import { LevelBadge, LevelBar } from "./LevelBar";
import { TapTarget } from "./TapTarget";

/** The hero city: places to go, the hero in the middle (SPEC S1). */
export function City() {
  const { state, go, today, maybeAnnounceLast } = useGame();
  const golden = state.golden.letters;
  const goldenOpen = !!golden && !golden.done && golden.day === today();
  useEffect(() => { if (!maybeAnnounceLast(true)) say("city_hi"); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const stars = state.heroes[state.activeHero]?.stars ?? 0;
  const [picking, setPicking] = useState(false);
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
          <button type="button" aria-label="hero" onClick={() => { sfx.tap(); setPicking(true); say("hero_pick"); }} className="active:scale-95">
            <Hero id={state.activeHero} worn={state.worn} stage={visualStage(heroLevel(state, state.activeHero), CONFIG.levels)} size={210} />
          </button>
          <LevelBar stars={stars} />
        </div>

        <div className="flex flex-col items-center gap-6">
          <TapTarget label="place-shop" voice="place_shop" onEnter={() => go({ name: "shop" })}
            className="flex h-[30vh] w-[20vw] items-center justify-center rounded-3xl bg-gradient-to-b from-amber-400 to-orange-600 text-[12vh] shadow-2xl ring-4 ring-white/30">🛒</TapTarget>
          <TapTarget label="place-album" voice="place_album" onEnter={() => go({ name: "album" })}
            className="flex h-[24vh] w-[16vw] items-center justify-center rounded-3xl bg-gradient-to-b from-emerald-400 to-teal-700 text-[10vh] shadow-2xl ring-4 ring-white/30">📒</TapTarget>
        </div>
      </div>
      {picking && <HeroPicker onClose={() => setPicking(false)} />}
    </div>
  );
}

/** Choose the hero to play with: owned heroes switch on one tap; others show what opens them. */
function HeroPicker({ onClose }: { onClose: () => void }) {
  const { state, update } = useGame();
  const max = maxHeroLevel(state);
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center gap-6 bg-indigo-950" aria-label="hero-picker">
      <div className="absolute left-4 top-4"><button type="button" aria-label="back" onClick={onClose}
        className="flex h-20 w-20 items-center justify-center rounded-full bg-white/25 ring-4 ring-white/60">
        <svg viewBox="0 0 40 40" width="46" height="46" aria-hidden><path d="M8 20 H30 M21 10 L31 20 L21 30" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button></div>
      {HERO_ROSTER.map((id) => {
        const owned = !!state.heroes[id];
        const item = SHOP_BY_ID[`hero:${id}`];
        const lockLevel = item.lock && "level" in item.lock ? item.lock.level : 0;
        const active = state.activeHero === id;
        return (
          <button key={id} type="button" aria-label={`pick-${id}`} data-owned={owned || undefined}
            onClick={() => {
              if (owned) { update((x) => selectHero(x, id)); sfx.success(); say(`hello_${id}`); onClose(); return; }
              sfx.soft();
              say(max >= lockLevel ? [`herobuy_${id}`] : [`hero_${id}`, `locked_level_${lockLevel}`]);
            }}
            className={`relative flex h-[60vh] w-[20vw] flex-col items-center justify-center gap-3 rounded-3xl ${owned ? "bg-white/90" : "bg-white/30"} ${active ? "ring-[8px] ring-green-400" : ""}`}>
            <div className={owned ? "" : "opacity-50 grayscale"}><Hero id={id} worn={active ? state.worn : []} size={150} /></div>
            {owned
              ? <LevelBadge level={heroLevel(state, id)} size={56} />
              : max >= lockLevel
                ? <span className="rounded-full bg-indigo-900 px-4 py-1 text-3xl font-bold text-yellow-300" dir="ltr">🛒 {item.price} ⚡</span>
                : <span className="flex items-center gap-2 text-5xl">🔒<LevelBadge level={lockLevel} size={56} /></span>}
          </button>
        );
      })}
    </div>
  );
}
