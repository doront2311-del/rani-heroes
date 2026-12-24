"use client";
// A letter drawn from its stroke template, so the shape he sees is the shape he writes.
import { LETTER_BY_CH } from "@/lib/content/letters";

export function LetterGlyph({ ch, size, color = "currentColor", weight = 11 }: { ch: string; size: string | number; color?: string; weight?: number }) {
  const l = LETTER_BY_CH[ch];
  if (!l) return <span>{ch}</span>;
  const d = l.strokes.map((s) => "M" + s.map(([x, y]) => `${x} ${y}`).join(" L")).join(" ");
  return (
    <svg viewBox="-4 -4 108 108" style={{ width: size, height: size }} aria-hidden>
      <path d={d} stroke={color} strokeWidth={weight} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
