"use client";
// First screen: one big tap starts the session (browsers need a tap before sound can play).
import ActiveHero from "../ActiveHero";

export default function Start({ onStart }: { onStart: () => void }) {
  return (
    <button type="button" data-testid="start" onClick={onStart} className="flex h-full w-full flex-col items-center justify-center gap-6">
      <ActiveHero size={220} />
      <span className="flex h-28 w-28 items-center justify-center rounded-full bg-emerald-500 text-6xl anim-glow">▶</span>
    </button>
  );
}
