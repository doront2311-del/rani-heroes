"use client";
// Shop and dressing room (SPEC S7, S8). Tap = hear name and price; tap again = buy / wear.
import { useEffect, useRef, useState } from "react";
import { say, sfx } from "@/lib/audio";
import { CONFIG } from "@/lib/config";
import { SHOP, type HeroId, type ShopItem } from "@/lib/content/heroes";
import { isUnlocked, visualStage } from "@/lib/economy";
import { applyBuy, heroLevel, knownLetters, maxHeroLevel, selectHero, toggleWear } from "@/lib/game/state";
import { logEvent } from "@/lib/storage";
import { useGame } from "./GameContext";
import { Coins, HomeButton } from "./Chrome";
import { Hero } from "./Hero";
import { now } from "./games/ladder";

export function Shop() {
  const { state, update } = useGame();
  const [armed, setArmed] = useState<string | null>(null);
  const armedAt = useRef(0);
  const [celebrate, setCelebrate] = useState(false);
  useEffect(() => { say("shop_hi"); }, []);

  const wallet = { coins: state.coins, owned: state.owned, maxHeroLevel: maxHeroLevel(state), knownLetters: knownLetters(state) };

  function voiceFor(item: ShopItem) {
    if (item.kind === "hero") {
      const id = item.id.slice(5);
      return state.owned.includes(item.id) || item.price === 0 ? `hero_${id}` : `herobuy_${id}`;
    }
    return `shop_${item.id}`;
  }

  function tap(item: ShopItem) {
    const owned = state.owned.includes(item.id);
    const second = armed === item.id && now() - armedAt.current < CONFIG.nav.secondTapWindowMs;
    if (owned && item.kind !== "hero") {
      // Owned gear: one tap puts it on or takes it off.
      const on = !state.worn.includes(item.id);
      update((s) => toggleWear(s, item.id));
      sfx.tap();
      say(on ? "wear_on" : "wear_off");
      return;
    }
    if (owned && item.kind === "hero") {
      const id = item.id.slice(5) as HeroId;
      if (second || state.activeHero === id) { update((s) => selectHero(s, id)); say(`hello_${id}`); setArmed(null); return; }
      sfx.tap(); say(`hero_${id}`); setArmed(item.id); armedAt.current = now(); return;
    }
    if (!isUnlocked(item.lock, wallet)) {
      sfx.soft();
      say([voiceFor(item), item.lock && "level" in item.lock ? "locked_level" : "locked_letters"]);
      return;
    }
    if (!second) { sfx.tap(); say(voiceFor(item)); setArmed(item.id); armedAt.current = now(); return; }
    setArmed(null);
    const r = applyBuy(state, item.id);
    if (!r.result.ok) { sfx.soft(); say("buy_no"); return; }
    let next = r.state;
    if (item.kind !== "hero") next = toggleWear(next, item.id);
    update(() => next);
    logEvent("item_purchased", { item_id: item.id, price: item.price, balance_after: next.coins });
    sfx.levelUp();
    setCelebrate(true);
    setTimeout(() => setCelebrate(false), 1500);
    say(item.kind === "hero" ? ["buy_ok", `hello_${item.id.slice(5)}`] : ["buy_ok", "wear_on"]);
  }

  return (
    <div className="shop-bg relative flex h-full w-full" aria-label="shop">
      <div className="absolute left-4 top-4 z-10"><HomeButton /></div>
      <div className="absolute right-4 top-4 z-10"><Coins /></div>
      <div className="flex w-[30vw] flex-col items-center justify-center">
        <div className={celebrate ? "levelup" : ""}>
          <Hero id={state.activeHero} worn={state.worn} stage={visualStage(heroLevel(state, state.activeHero), CONFIG.levels)} size={240} pose={celebrate ? "cheer" : "stand"} />
        </div>
      </div>
      <div className="grid flex-1 grid-cols-5 content-center gap-4 p-6 pt-24">
        {SHOP.map((item) => {
          const owned = state.owned.includes(item.id);
          const locked = !owned && !isUnlocked(item.lock, wallet);
          const worn = state.worn.includes(item.id) || (item.kind === "hero" && state.activeHero === item.id.slice(5));
          return (
            <button key={item.id} type="button" aria-label={`shop-${item.id}`} data-owned={owned || undefined} data-locked={locked || undefined} onClick={() => tap(item)}
              className={`relative flex h-[22vh] flex-col items-center justify-center rounded-2xl shadow-lg transition ${owned ? "bg-white" : "bg-white/80"} ${armed === item.id ? "armed" : ""} ${worn ? "ring-[6px] ring-green-400" : ""}`}>
              {item.kind === "hero"
                ? <Hero id={item.id.slice(5) as HeroId} worn={[]} size={70} />
                : <span className="text-[9vh]">{item.icon}</span>}
              {!owned && !locked && (
                <span className="mt-1 flex items-center gap-1 rounded-full bg-indigo-900 px-3 py-0.5 text-2xl font-bold text-yellow-300" dir="ltr">
                  {item.price === 0 ? "✓" : <>{item.price} ⚡</>}
                </span>
              )}
              {locked && (
                <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-2xl bg-slate-900/60">
                  <span className="text-6xl">🔒</span>
                  {item.lock && "level" in item.lock
                    ? <span className="rounded-full bg-amber-400 px-3 text-2xl font-black text-indigo-950" dir="ltr">⭐ {item.lock.level}</span>
                    : <span className="rounded-full bg-amber-400 px-3 text-2xl">📒</span>}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
