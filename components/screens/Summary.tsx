"use client";
// Session summary (S16): the hero runs, today's bolts, the level bar with the end bonus,
// the stickers earned; then shop or goodbye.
import { useEffect } from "react";
import { getVoice } from "@/lib/audio";
import { playSfx } from "@/lib/audio/sfx";
import ActiveHero from "../ActiveHero";
import { stickerDef } from "../stickers";
import LevelBar from "../ui/LevelBar";

export default function Summary({ coins, stickers, onShop, onBye }: { coins: number; stickers: string[]; onShop: () => void; onBye: () => void }) {
  useEffect(() => {
    playSfx("whoosh");
    getVoice().say("summary");
  }, []);
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-6" data-testid="summary" data-coins={coins}>
      <ActiveHero mood="run" size={180} />
      <div className="flex max-w-[40rem] flex-wrap justify-center gap-1 text-4xl">
        {Array.from({ length: Math.max(0, coins) }, (_, i) => (
          <span key={i} className="anim-pop" style={{ animationDelay: `${i * 60}ms` }}>⚡</span>
        ))}
      </div>
      <LevelBar width={360} />
      <div className="flex gap-3 text-5xl" data-testid="summary-stickers">
        {stickers.map((id) => (
          <span key={id} className={`anim-pop rounded-full bg-white px-3 py-1 text-slate-900 ${id.startsWith("gold:") ? "ring-4 ring-yellow-400" : ""}`}>
            {stickerDef(id)?.face}
          </span>
        ))}
      </div>
      <div className="mt-4 flex gap-16">
        <button type="button" data-testid="summary-shop" onClick={onShop} className="flex h-28 w-28 items-center justify-center rounded-full bg-emerald-500 text-6xl">🛒</button>
        <button type="button" data-testid="summary-bye" onClick={onBye} className="flex h-28 w-28 items-center justify-center rounded-full bg-sky-600 text-6xl">👋</button>
      </div>
    </div>
  );
}
