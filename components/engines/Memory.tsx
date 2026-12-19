"use client";
// Engine E7 "memory": find pairs. A mismatch just turns back; done when every pair is found.
import { useRef, useState, type ReactNode } from "react";
import { GAME } from "@/config/game";
import { getVoice } from "@/lib/audio";
import { playSfx } from "@/lib/audio/sfx";

export interface Card {
  id: string;
  pair: string;
  content: ReactNode;
  /** Said when the card is turned. */
  voice?: string;
}

export default function Memory({
  cards,
  matchVoice,
  locked,
  onDone,
}: {
  cards: Card[];
  matchVoice: (pair: string) => string | undefined;
  locked: boolean;
  onDone: () => void;
}) {
  const [open, setOpen] = useState<string[]>([]);
  const [found, setFound] = useState<string[]>([]);
  const busy = useRef(false);
  const pairs = new Set(cards.map((c) => c.pair)).size;

  const turn = (c: Card) => {
    if (busy.current || locked || open.includes(c.id) || found.includes(c.pair)) return;
    if (c.voice) getVoice().say(c.voice);
    const now = [...open, c.id];
    setOpen(now);
    if (now.length < 2) return;
    const [a, b] = now.map((id) => cards.find((x) => x.id === id)!);
    busy.current = true;
    if (a.pair === b.pair) {
      playSfx("correct");
      const v = matchVoice(a.pair);
      const said = v ? getVoice().say(v) : Promise.resolve();
      const all = [...found, a.pair];
      setFound(all);
      setOpen([]);
      busy.current = false;
      if (all.length === pairs) void said.then(onDone);
    } else {
      setTimeout(() => {
        setOpen([]);
        busy.current = false;
      }, GAME.memory.flipBackMs);
    }
  };

  return (
    <div className={`grid gap-5 ${cards.length > 6 ? "grid-cols-4" : "grid-cols-3"}`} data-testid="memory">
      {cards.map((c) => {
        const shown = open.includes(c.id) || found.includes(c.pair);
        return (
          <button
            key={c.id}
            type="button"
            data-testid="card"
            data-pair={c.pair}
            data-shown={shown}
            onClick={() => turn(c)}
            className={`flex h-36 w-36 items-center justify-center rounded-3xl text-7xl font-bold transition-colors duration-200
              ${shown ? "bg-white text-slate-900" : "bg-indigo-500"} ${found.includes(c.pair) ? "ring-8 ring-yellow-300" : ""}`}
          >
            {shown ? c.content : "⚡"}
          </button>
        );
      })}
    </div>
  );
}
