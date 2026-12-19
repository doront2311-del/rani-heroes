"use client";
// Sticker album (S16): a page per world, silhouettes for stickers not earned yet, tap = voice.
import { useState } from "react";
import { getVoice } from "@/lib/audio";
import { stickerId } from "@/lib/session";
import { useGameData } from "./data";
import { STICKERS, type StickerDef } from "./stickers";
import { PLACE_ICONS } from "./screens/City";
import HomeButton from "./ui/HomeButton";

const PAGES: StickerDef["world"][] = ["letters", "numbers", "english", "track"];

export default function Album({ onHome }: { onHome: () => void }) {
  const { state } = useGameData();
  const [page, setPage] = useState<StickerDef["world"]>("letters");
  const items = STICKERS.filter((s) => s.world === page);
  return (
    <div className="relative flex h-full w-full flex-col items-center gap-4 pt-4" data-testid="album" data-page={page}>
      <HomeButton onHome={onHome} />
      <div className="flex gap-4">
        {PAGES.map((p) => (
          <button
            key={p}
            type="button"
            data-testid={`album-${p}`}
            onClick={() => setPage(p)}
            className={`flex h-20 w-20 items-center justify-center rounded-2xl text-5xl ${page === p ? "bg-sky-700 ring-4 ring-yellow-300" : "bg-slate-800/80"}`}
          >
            {PLACE_ICONS[p]}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-8 gap-3">
        {items.map((s) => {
          const got = state.stickers.includes(stickerId(s.world, s.item));
          const gold = state.stickers.includes(stickerId(s.world, s.item, true));
          return (
            <button
              key={s.item}
              type="button"
              data-testid="sticker"
              data-got={got}
              disabled={!got}
              onClick={() => getVoice().say(s.voice)}
              className={`flex h-24 w-24 items-center justify-center rounded-full text-4xl
                ${got ? "bg-white text-slate-900" : "bg-slate-800 opacity-40 brightness-0"} ${gold ? "ring-8 ring-yellow-400" : ""}`}
            >
              {s.face}
            </button>
          );
        })}
      </div>
    </div>
  );
}
