"use client";
// Hero city (SPEC S1): six places, the chosen hero in the middle. Icons only.
import { PLACES, V, type Place } from "@/config/voice";
import ActiveHero from "../ActiveHero";
import LevelBar from "../ui/LevelBar";
import TapIcon from "../ui/TapIcon";

export const PLACE_ICONS: Record<Place, string> = {
  letters: "🗼",
  numbers: "🌉",
  english: "✈️",
  track: "🏁",
  shop: "🛒",
  album: "📒",
};

export default function City({
  coins,
  golden,
  closed = [],
  onEnter,
}: {
  coins: number;
  /** Places that still have today's golden mission. */
  golden: Partial<Record<Place, boolean>>;
  /** Worlds the parent closed (S11): not shown. */
  closed?: readonly string[];
  onEnter: (p: Place) => void;
}) {
  const left = PLACES.slice(0, 3).filter((p) => !closed.includes(p));
  const right = PLACES.slice(3).filter((p) => !closed.includes(p));
  const icon = (p: Place) => (
    <TapIcon key={p} voiceKey={V.place(p)} onEnter={() => onEnter(p)} glow={!!golden[p]} size={140} testId={`place-${p}`}>
      {PLACE_ICONS[p]}
    </TapIcon>
  );
  return (
    <div className="flex h-full w-full items-center justify-around bg-gradient-to-b from-sky-900 to-slate-900" data-testid="city">
      <div className="absolute top-4 right-1/2 flex translate-x-1/2 items-center gap-2 rounded-full bg-slate-800/80 px-5 py-2 text-4xl" data-testid="balance">
        <span>⚡</span>
        <b>{coins}</b>
      </div>
      <div className="flex flex-col gap-8">{left.map(icon)}</div>
      <div className="flex flex-col items-center gap-3">
        <ActiveHero size={200} />
        <LevelBar />
      </div>
      <div className="flex flex-col gap-8">{right.map(icon)}</div>
    </div>
  );
}
