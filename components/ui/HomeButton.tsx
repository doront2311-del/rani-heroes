"use client";
// Fixed home button (SPEC S1). Inside a mission it needs a long press so taps by accident don't quit.
import { useRef, useState } from "react";
import { GAME } from "@/config/game";
import { getVoice } from "@/lib/audio";

export default function HomeButton({ onHome, longPress = false }: { onHome: () => void; longPress?: boolean }) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [holding, setHolding] = useState(false);
  const cancel = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
  };
  const go = () => {
    cancel();
    getVoice().say("home");
    onHome();
  };
  return (
    <button
      type="button"
      data-testid="home"
      aria-label="home"
      className="absolute top-3 left-3 z-30 flex h-20 w-20 items-center justify-center rounded-full bg-slate-800/80 text-5xl"
      onClick={longPress ? undefined : go}
      onPointerDown={
        longPress
          ? () => {
              setHolding(true);
              timer.current = setTimeout(go, GAME.nav.homeLongPressMs);
            }
          : undefined
      }
      onPointerUp={longPress ? cancel : undefined}
      onPointerLeave={longPress ? cancel : undefined}
      onPointerCancel={longPress ? cancel : undefined}
    >
      <span className={holding ? "scale-75 opacity-60 transition-all duration-1000" : "transition-all"}>🏠</span>
    </button>
  );
}
