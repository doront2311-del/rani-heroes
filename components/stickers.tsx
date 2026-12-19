"use client";
// Sticker catalogue (S16): one sticker per item per world; golden missions add a gold version.
import { EN_CATEGORIES } from "@/config/english";
import { LETTER_ORDER, LETTERS } from "@/config/letters";
import { NUMBER_ORDER } from "@/config/numbers";
import { TRACKS } from "@/config/tracks";
import { V } from "@/config/voice";
import type { ReactNode } from "react";

export interface StickerDef {
  world: "letters" | "numbers" | "english" | "track";
  item: string;
  face: ReactNode;
  voice: string;
}

export const STICKERS: StickerDef[] = [
  ...LETTER_ORDER.map((ch) => ({ world: "letters" as const, item: ch, face: <span className="flex items-center gap-1"><b>{ch}</b>{LETTERS[ch].words[0].pic}</span>, voice: V.letterLike(ch, 0) })),
  ...NUMBER_ORDER.map((n) => ({ world: "numbers" as const, item: String(n), face: <b>{n}</b>, voice: V.numSay(n) })),
  ...EN_CATEGORIES.map((c) => ({ world: "english" as const, item: c.id, face: c.pic, voice: V.enCat(c.id) })),
  ...TRACKS.map((t) => ({ world: "track" as const, item: String(t.id), face: t.kind === "maze" ? "🌀" : "🛤️", voice: V.game(t.kind === "maze" ? "maze" : "track") })),
];

export const stickerDef = (id: string) => {
  const [w, item] = id.replace(/^gold:/, "").split(/:(.*)/s);
  return STICKERS.find((s) => s.world === w && s.item === item);
};
