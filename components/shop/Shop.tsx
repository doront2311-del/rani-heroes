"use client";
// Shop (SPEC S7): everything visible; price in bolts; tap = name and price, second tap = buy.
// Locked items say so. No refunds, no surprise boxes, no real money.
import { useEffect, useState } from "react";
import { SHOP, type ShopItem } from "@/config/shop";
import { V } from "@/config/voice";
import { getVoice } from "@/lib/audio";
import { playSfx } from "@/lib/audio/sfx";
import { heroOfItem, ICON_PRICE_MAX, isUnlocked, maxHeroLevel } from "@/lib/economy";
import { useGameData } from "../data";
import Hero from "../Hero";
import HomeButton from "../ui/HomeButton";
import TapIcon from "../ui/TapIcon";

export function Price({ n }: { n: number }) {
  if (n > ICON_PRICE_MAX) {
    return (
      <span className="flex items-center gap-1 text-xl font-bold">
        <b>{n}</b>⚡
      </span>
    );
  }
  return (
    <span className="flex max-w-[9rem] flex-wrap justify-center text-[0.7rem] leading-none" aria-label={`price-${n}`}>
      {Array.from({ length: n }, (_, i) => (
        <span key={i}>⚡</span>
      ))}
    </span>
  );
}

function ItemPic({ item }: { item: ShopItem }) {
  const hero = heroOfItem(item.id);
  if (hero) return <Hero heroId={hero} size={70} />;
  return <span>{item.pic}</span>;
}

export default function Shop({ onHome, onDress }: { onHome: () => void; onDress: () => void }) {
  const { state, knownLetters, buyItem } = useGameData();
  const [celebrate, setCelebrate] = useState<string | null>(null);
  const maxLevel = maxHeroLevel(state);

  useEffect(() => {
    getVoice().say("shop_hi");
  }, []);

  const tryBuy = async (item: ShopItem) => {
    const r = await buyItem(item.id);
    if (r === "ok") {
      playSfx("coin");
      setCelebrate(item.id);
      setTimeout(() => setCelebrate(null), 1500);
      getVoice().say("buy_ok");
    } else if (r === "poor") getVoice().say("buy_no");
    else if (r === "locked") getVoice().say("locked");
  };

  return (
    <div className="relative flex h-full w-full flex-col items-center gap-4 pt-4" data-testid="shop">
      <HomeButton onHome={onHome} />
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-2 rounded-full bg-slate-800/80 px-5 py-2 text-4xl" data-testid="shop-balance" data-coins={state.coins}>
          <span>⚡</span>
          <b>{state.coins}</b>
        </div>
        <button type="button" onClick={onDress} data-testid="dress" className="flex h-20 w-20 items-center justify-center rounded-full bg-slate-800/80 text-5xl">
          🪞
        </button>
      </div>
      <div className="grid grid-cols-7 gap-4 px-6" data-testid="shop-grid">
        {SHOP.map((item) => {
          const owned = state.owned.includes(item.id);
          const locked = !owned && !isUnlocked(item, maxLevel, knownLetters);
          return (
            <div key={item.id} className="flex flex-col items-center gap-1">
              <div className="relative">
                <TapIcon
                  voiceKey={locked ? "locked" : owned ? (heroOfItem(item.id) ? V.heroInfo(heroOfItem(item.id)!) : "buy_ok") : V.shopItem(item.id)}
                  onEnter={() => (locked || owned ? getVoice().say(locked ? "locked" : "buy_ok") : void tryBuy(item))}
                  forceTwoTap
                  size={104}
                  dim={locked}
                  glow={celebrate === item.id}
                  testId={`shop-${item.id}`}
                  className={owned ? "ring-4 ring-emerald-400" : ""}
                >
                  <ItemPic item={item} />
                </TapIcon>
                {locked && <span className="pointer-events-none absolute -top-2 -left-2 text-3xl">🔒</span>}
                {owned && <span className="pointer-events-none absolute -top-2 -left-2 text-3xl">✅</span>}
              </div>
              {!owned && <Price n={item.price} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
