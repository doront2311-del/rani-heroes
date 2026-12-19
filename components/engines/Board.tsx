"use client";
// Engine E5 "sound board": tap every picture to hear it. Done when all were heard.
import { useRef, useState, type ReactNode } from "react";
import { getVoice } from "@/lib/audio";

export interface Tile {
  id: string;
  content: ReactNode;
  voice: string[];
}

export default function Board({ tiles, locked, onDone }: { tiles: Tile[]; locked: boolean; onDone: () => void }) {
  const [heard, setHeard] = useState<string[]>([]);
  const finished = useRef(false);
  return (
    <div className="grid grid-cols-3 gap-6" data-testid="board">
      {tiles.map((t) => (
        <button
          key={t.id}
          type="button"
          data-testid="tile"
          data-heard={heard.includes(t.id)}
          disabled={locked}
          onClick={() => {
            const said = getVoice().say(t.voice);
            const next = heard.includes(t.id) ? heard : [...heard, t.id];
            setHeard(next);
            if (!finished.current && next.length === tiles.length) {
              finished.current = true;
              void said.then(onDone);
            }
          }}
          className={`flex h-40 w-40 items-center justify-center rounded-3xl bg-white text-8xl transition-all
            ${heard.includes(t.id) ? "ring-8 ring-yellow-300" : ""}`}
        >
          {t.content}
        </button>
      ))}
    </div>
  );
}
