"use client";
// Icon button for a child who cannot read (SPEC S1): first tap says what it is,
// a second tap within GAME.nav.secondTapWindowMs enters. Never shows text.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { GAME } from "@/config/game";
import { getVoice } from "@/lib/audio";
import { playSfx } from "@/lib/audio/sfx";
import { useSettings } from "../settings";

export default function TapIcon({
  voiceKey,
  onEnter,
  children,
  size = 112,
  glow = false,
  dim = false,
  testId,
  className = "",
  forceTwoTap = false,
}: {
  /** Always ask for a second tap (purchases), even if the parent turned button voices off. */
  forceTwoTap?: boolean;
  voiceKey: string;
  onEnter: () => void;
  children: ReactNode;
  size?: number;
  glow?: boolean;
  dim?: boolean;
  testId?: string;
  className?: string;
}) {
  const { voiceOnButtons } = useSettings();
  const [armed, setArmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const tap = () => {
    if ((!voiceOnButtons && !forceTwoTap) || armed) {
      if (timer.current) clearTimeout(timer.current);
      setArmed(false);
      playSfx("tap");
      onEnter();
      return;
    }
    getVoice().say(voiceKey);
    setArmed(true);
    timer.current = setTimeout(() => setArmed(false), GAME.nav.secondTapWindowMs);
  };

  const px = Math.max(size, GAME.nav.minIconPx);
  return (
    <button
      type="button"
      onClick={tap}
      data-testid={testId}
      data-armed={armed}
      aria-label={voiceKey}
      className={`flex items-center justify-center rounded-3xl bg-slate-800/80 transition-transform duration-150 select-none
        ${armed ? "scale-110 ring-4 ring-sky-300" : ""} ${glow ? "anim-glow" : ""} ${dim ? "opacity-50" : ""} ${className}`}
      style={{ width: px, height: px, fontSize: px * 0.55, lineHeight: 1 }}
    >
      {children}
    </button>
  );
}
