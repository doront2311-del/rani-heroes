"use client";
// Dressing room (SPEC S8): pick the active hero and put gear on or off. Bought gear fits every hero.
import { FREE_HERO, HEROES } from "@/config/heroes";
import { SHOP } from "@/config/shop";
import { V } from "@/config/voice";
import { getVoice } from "@/lib/audio";
import ActiveHero from "../ActiveHero";
import { useGameData } from "../data";
import Hero from "../Hero";
import HomeButton from "../ui/HomeButton";

export default function Dressing({ onBack }: { onBack: () => void }) {
  const { state, toggleGear, selectHero } = useGameData();
  const heroes = HEROES.filter((h) => h.id === FREE_HERO || state.heroes[h.id]);
  const gear = SHOP.filter((i) => i.kind === "gear" && state.owned.includes(i.id));
  const worn = state.equipped[state.activeHero] ?? [];

  return (
    <div className="relative flex h-full w-full items-center justify-around" data-testid="dressing">
      <HomeButton onHome={onBack} />
      <div className="flex flex-col gap-4" data-testid="hero-list">
        {heroes.map((h) => (
          <button
            key={h.id}
            type="button"
            data-testid={`pick-${h.id}`}
            data-active={state.activeHero === h.id}
            onClick={() => {
              void selectHero(h.id);
              getVoice().say(V.heroHello(h.id));
            }}
            className={`rounded-3xl p-2 ${state.activeHero === h.id ? "bg-sky-700 ring-4 ring-yellow-300" : "bg-slate-800/80"}`}
          >
            <Hero heroId={h.id} size={70} />
          </button>
        ))}
      </div>
      <ActiveHero size={260} mood="cheer" />
      <div className="grid grid-cols-2 gap-4" data-testid="gear-list">
        {gear.map((g) => {
          const on = worn.includes(g.id);
          return (
            <button
              key={g.id}
              type="button"
              data-testid={`wear-${g.id}`}
              data-on={on}
              onClick={() => {
                void toggleGear(g.id);
                getVoice().say(on ? "wear_off" : "wear_on");
              }}
              className={`flex h-28 w-28 items-center justify-center rounded-3xl text-6xl ${on ? "bg-emerald-600 ring-4 ring-yellow-300" : "bg-slate-800/80"}`}
            >
              {g.pic}
            </button>
          );
        })}
      </div>
    </div>
  );
}
