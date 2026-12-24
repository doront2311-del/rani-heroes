"use client";
// Shop and dressing room (SPEC S7, S8). Tap = hear name and price; tap again = buy / wear.
// Layout: the hero and his level on the side; the heroes in their own strip; items in category tabs,
// each tab ordered from open items to the highest level.
import { useEffect, useRef, useState } from "react";
import { say, sfx } from "@/lib/audio";
import { CONFIG } from "@/lib/config";
import { SHOP, SHOP_CATEGORIES, type HeroId, type ShopCategory, type ShopItem } from "@/lib/content/heroes";
import { isUnlocked, visualStage } from "@/lib/economy";
import { applyBuy, heroLevel, knownLetters, maxHeroLevel, selectHero, toggleWear } from "@/lib/game/state";
import { logEvent } from "@/lib/storage";
import { useGame } from "./GameContext";
import { BackButton, Coins } from "./Chrome";
import { Hero, VIEW_FOR, VIEWS } from "./Hero";
import { LevelBadge, LevelBar } from "./LevelBar";
import { now } from "./games/ladder";

export function Shop() {
  const { state, update } = useGame();
  const [armed, setArmed] = useState<string | null>(null);
  const armedAt = useRef(0);
  const [celebrate, setCelebrate] = useState(false);
  const [tab, setTab] = useState<ShopCategory>("cape");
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
      say([voiceFor(item), item.lock && "level" in item.lock ? `locked_level_${item.lock.level}` : "locked_letters"]);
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

  const level = heroLevel(state, state.activeHero);
  const stars = state.heroes[state.activeHero]?.stars ?? 0;
  const heroes = SHOP.filter((i) => i.kind === "hero");
  const items = SHOP.filter((i) => i.cat === tab);

  function tile(item: ShopItem, preview: React.ReactNode, cls: string) {
    const owned = state.owned.includes(item.id);
    const locked = !owned && !isUnlocked(item.lock, wallet);
    const worn = state.worn.includes(item.id) || (item.kind === "hero" && state.activeHero === item.id.slice(5));
    const heroLv = item.kind === "hero" && owned ? heroLevel(state, item.id.slice(5) as HeroId) : 0;
    return (
      <button key={item.id} type="button" aria-label={`shop-${item.id}`} data-owned={owned || undefined} data-locked={locked || undefined} data-worn={worn || undefined} onClick={() => tap(item)}
        className={`relative flex flex-col items-center justify-center overflow-hidden rounded-2xl shadow-lg transition ${cls} ${owned ? "bg-white" : "bg-white/80"} ${armed === item.id ? "armed" : ""} ${worn ? "ring-[6px] ring-green-400" : ""}`}>
        {preview}
        {!owned && !locked && (
          <span className="mt-1 flex items-center gap-1 rounded-full bg-indigo-900 px-3 py-0.5 text-xl font-bold text-yellow-300" dir="ltr">
            {item.price === 0 ? "✓" : <>{item.price} ⚡</>}
          </span>
        )}
        {heroLv > 0 && <span className="absolute left-1 top-1"><LevelBadge level={heroLv} size={34} /></span>}
        {locked && (
          <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-2xl bg-slate-900/60">
            <span className="text-5xl">🔒</span>
            {item.lock && "level" in item.lock && <LevelBadge level={item.lock.level} size={48} />}
          </span>
        )}
      </button>
    );
  }

  const view = VIEW_FOR[tab];
  const [, , vw, vh] = VIEWS[view];
  const previewH = 112;

  return (
    <div className="shop-bg relative flex h-full w-full" aria-label="shop">
      <div className="absolute left-4 top-4 z-10"><BackButton to={{ name: "city" }} /></div>
      <div className="absolute right-4 top-4 z-10"><Coins /></div>
      <aside className="flex w-[25vw] flex-col items-center justify-center gap-4">
        <div className={celebrate ? "levelup" : ""}>
          <Hero id={state.activeHero} worn={state.worn} stage={visualStage(level, CONFIG.levels)} size={210} pose={celebrate ? "cheer" : "stand"} />
        </div>
        <div className="flex items-center gap-3">
          <button type="button" aria-label="hero-level" data-level={level} onClick={() => { sfx.tap(); say(`hero_level_${Math.min(level, 15)}`); }} className="active:scale-95">
            <LevelBadge level={level} size={76} />
          </button>
          <LevelBar stars={stars} width={170} />
        </div>
      </aside>
      <div className="flex flex-1 flex-col gap-3 px-5 pb-4 pt-[11vh]">
        <section aria-label="shop-heroes" className="flex items-center gap-3 rounded-3xl bg-indigo-950/45 p-3 ring-4 ring-white/20">
          <button type="button" aria-label="heroes-label" onClick={() => { sfx.tap(); say("shop_heroes"); }}
            className="flex h-[18vh] w-[9vh] items-center justify-center rounded-2xl bg-white/15 text-[6vh]">🦸</button>
          {heroes.map((item) => tile(item, <Hero id={item.id.slice(5) as HeroId} worn={[]} size={78} view="head" />, "h-[18vh] flex-1"))}
        </section>
        <nav aria-label="shop-tabs" className="flex gap-3">
          {SHOP_CATEGORIES.map((c) => (
            <button key={c.id} type="button" aria-label={`shop-tab-${c.id}`} data-active={tab === c.id || undefined}
              onClick={() => { sfx.tap(); setTab(c.id); setArmed(null); say(`shop_tab_${c.id}`); }}
              className={`flex h-[10vh] flex-1 items-center justify-center rounded-2xl text-[6vh] shadow-lg transition ${tab === c.id ? "scale-105 bg-white ring-4 ring-yellow-300" : "bg-white/30"}`}>
              {c.id === "cape" ? <CapeIcon /> : c.icon}
            </button>
          ))}
        </nav>
        <div aria-label="shop-items" className="grid flex-1 grid-cols-5 gap-3 rounded-3xl bg-white/10 p-3">
          {items.map((item) => tile(item, <Hero id={state.activeHero} worn={[item.id]} size={(previewH * vw) / vh} view={view} />, "h-full"))}
        </div>
      </div>
    </div>
  );
}

/** There is no cape emoji: a small red cape. */
function CapeIcon() {
  return (
    <svg viewBox="0 0 40 40" width="6vh" height="6vh" aria-hidden>
      <path d="M12 6 L28 6 L35 36 Q20 32 5 36 Z" fill="#e23b5a" />
      <path d="M12 6 Q20 12 28 6" stroke="#fde047" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  );
}
