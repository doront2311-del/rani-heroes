"use client";
// Session opening (SPEC S1): hero says hello → pen grip reminder (GAME.session.gripReminderMs,
// a tap skips) → city.
import { useEffect, useState } from "react";
import { GAME } from "@/config/game";
import { V } from "@/config/voice";
import { getVoice } from "@/lib/audio";
import ActiveHero from "../ActiveHero";

export default function Intro({ heroId, onDone }: { heroId: string; onDone: () => void }) {
  const [step, setStep] = useState<"hello" | "grip">("hello");

  useEffect(() => {
    let alive = true;
    void getVoice()
      .say(V.heroHello(heroId))
      .then(() => alive && setStep("grip"));
    return () => {
      alive = false;
    };
  }, [heroId]);

  useEffect(() => {
    if (step !== "grip") return;
    getVoice().say("grip");
    const t = setTimeout(onDone, GAME.session.gripReminderMs);
    return () => clearTimeout(t);
  }, [step, onDone]);

  return (
    <button
      type="button"
      data-testid="intro"
      data-step={step}
      className="flex h-full w-full items-center justify-center gap-16"
      onClick={() => (step === "hello" ? setStep("grip") : onDone())}
    >
      <ActiveHero mood="cheer" size={200} />
      {step === "grip" && (
        <svg viewBox="0 0 120 120" width="260" height="260" aria-hidden className="anim-pop">
          {/* placeholder pen-grip drawing: pen held by thumb and two fingers */}
          <rect x="54" y="10" width="12" height="80" rx="4" fill="#38bdf8" transform="rotate(25 60 60)" />
          <path d="M48 96 L60 116 L66 92 Z" fill="#fbbf24" transform="rotate(25 60 60)" />
          <circle cx="44" cy="70" r="13" fill="#f1c9a5" />
          <circle cx="74" cy="64" r="12" fill="#f1c9a5" />
          <circle cx="66" cy="84" r="11" fill="#f1c9a5" />
        </svg>
      )}
    </button>
  );
}
