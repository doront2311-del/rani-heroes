"use client";
// First tap says what it is; a second tap within the window enters (SPEC S1).
import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { say, sfx } from "@/lib/audio";
import { CONFIG } from "@/lib/config";
import { useGame } from "./GameContext";

export function TapTarget({ voice, onEnter, children, className = "", style, label, glow }: {
  voice: string | string[];
  onEnter: () => void;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  label: string; // for tests and screen readers; never shown
  glow?: boolean;
}) {
  const { state } = useGame();
  const armedAt = useRef(0);
  const [armed, setArmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function tap() {
    const now = Date.now();
    if (!state.settings.buttonVoice || (armed && now - armedAt.current < CONFIG.nav.secondTapWindowMs)) {
      setArmed(false);
      sfx.whoosh();
      onEnter();
      return;
    }
    sfx.tap();
    say(voice);
    armedAt.current = now;
    setArmed(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setArmed(false), CONFIG.nav.secondTapWindowMs);
  }

  return (
    <button
      type="button"
      aria-label={label}
      onClick={tap}
      style={{ minWidth: CONFIG.nav.minIconPx, minHeight: CONFIG.nav.minIconPx, ...style }}
      className={`relative select-none transition-transform active:scale-95 ${armed ? "armed" : ""} ${glow ? "golden-glow" : ""} ${className}`}
    >
      {children}
    </button>
  );
}
