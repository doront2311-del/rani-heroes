"use client";
// Hero city (SPEC S1): six places, the chosen hero in the middle. Icons only.
import { PLACES, V, type Place } from "@/config/voice";
import Hero from "../Hero";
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
  heroId,
  golden,
  onEnter,
}: {
  heroId: string;
  /** Places that still have today's golden mission. */
  golden: Partial<Record<Place, boolean>>;
  onEnter: (p: Place) => void;
}) {
  const left = PLACES.slice(0, 3);
  const right = PLACES.slice(3);
  const icon = (p: Place) => (
    <TapIcon key={p} voiceKey={V.place(p)} onEnter={() => onEnter(p)} glow={!!golden[p]} size={140} testId={`place-${p}`}>
      {PLACE_ICONS[p]}
    </TapIcon>
  );
  return (
    <div className="flex h-full w-full items-center justify-around bg-gradient-to-b from-sky-900 to-slate-900" data-testid="city">
      <div className="flex flex-col gap-8">{left.map(icon)}</div>
      <Hero heroId={heroId} size={200} />
      <div className="flex flex-col gap-8">{right.map(icon)}</div>
    </div>
  );
}
