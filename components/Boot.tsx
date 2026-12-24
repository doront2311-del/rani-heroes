"use client";
import { useEffect, useState } from "react";
import { say } from "@/lib/audio";
import { CONFIG } from "@/lib/config";
import { useGame } from "./GameContext";
import { Hero } from "./Hero";

/** First tap: the tablet only allows sound and full screen after a touch. */
export function Boot({ onStart }: { onStart: () => void }) {
  const { state } = useGame();
  return (
    <button type="button" aria-label="start" onClick={onStart} className="flex h-full w-full flex-col items-center justify-center gap-6 bg-gradient-to-b from-indigo-900 to-sky-700">
      <Hero id={state.activeHero} worn={state.worn} size={200} pose="cheer" />
      <div className="pulse flex h-36 w-36 items-center justify-center rounded-full bg-amber-400 text-7xl text-indigo-950 shadow-2xl ring-8 ring-white/40">▶</div>
    </button>
  );
}

/** Greeting, then the pen-grip reminder (skippable), then the city (SPEC S1). */
export function Intro() {
  const { state, go } = useGame();
  const [step, setStep] = useState<"hello" | "grip">("hello");
  useEffect(() => {
    let alive = true;
    say(`hello_${state.activeHero}`).then(() => {
      if (!alive) return;
      setStep("grip");
      say("grip");
    });
    return () => { alive = false; };
  }, [state.activeHero]);
  useEffect(() => {
    if (step !== "grip") return;
    const t = setTimeout(() => go({ name: "city" }), CONFIG.session.gripReminderMs);
    return () => clearTimeout(t);
  }, [step, go]);
  return (
    <button type="button" aria-label="skip" onClick={() => go({ name: "city" })} className="flex h-full w-full items-center justify-center gap-16 bg-gradient-to-b from-indigo-900 to-sky-700">
      <Hero id={state.activeHero} worn={state.worn} size={220} pose={step === "hello" ? "cheer" : "stand"} />
      {step === "grip" && <GripPicture />}
    </button>
  );
}

function GripPicture() {
  // A hand holding a pen: two fingers on top, one below.
  return (
    <svg viewBox="0 0 220 160" width={340} aria-label="grip" className="grip-anim">
      <rect x="20" y="70" width="190" height="16" rx="8" fill="#ffd23f" transform="rotate(-25 110 78)" />
      <polygon points="200,30 222,20 212,42" fill="#333" />
      <ellipse cx="95" cy="100" rx="60" ry="38" fill="#f2c9a0" />
      <ellipse cx="135" cy="62" rx="26" ry="11" fill="#e8b88a" transform="rotate(-25 135 62)" />
      <ellipse cx="128" cy="78" rx="26" ry="11" fill="#e8b88a" transform="rotate(-25 128 78)" />
      <ellipse cx="140" cy="100" rx="24" ry="10" fill="#e0aa7c" transform="rotate(-25 140 100)" />
      <circle cx="152" cy="54" r="7" fill="#ff6b6b" opacity="0.8" /><circle cx="146" cy="70" r="7" fill="#ff6b6b" opacity="0.8" /><circle cx="156" cy="92" r="7" fill="#6bc1ff" opacity="0.8" />
    </svg>
  );
}

export function Bye() {
  const { state, go } = useGame();
  useEffect(() => { say("session_end"); }, []);
  return (
    <button type="button" aria-label="again" onClick={() => go({ name: "boot" })} className="flex h-full w-full flex-col items-center justify-center gap-8 bg-gradient-to-b from-indigo-950 to-indigo-800">
      <Hero id={state.activeHero} worn={state.worn} size={220} pose="cheer" />
      <div className="text-8xl">👋</div>
    </button>
  );
}
