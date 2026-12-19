"use client";
// Numbers E3 "how many?": count pictures, pick the number. Level sets the range.
import { GAME } from "@/config/game";
import { COUNT_PICS } from "@/config/numbers";
import { V } from "@/config/voice";
import { shuffle } from "@/lib/mission";
import ChoiceGrid from "./ChoiceGrid";
import type { GameModule } from "./types";

interface Item {
  n: number;
  pic: string;
  options: number[];
}

const maxFor = (level: number) => [5, 7, 10][Math.min(2, Math.max(0, level - 1))];

export const count: GameModule<Item> = {
  id: "count",
  world: "numbers",
  build(today, level, n, rand) {
    const target = Number(today);
    const max = Math.max(maxFor(level), target);
    return Array.from({ length: n }, (_, i) => {
      // Today's number comes up every other round; the rest are around it.
      const k = i % 2 === 0 ? target : 1 + Math.floor(rand() * max);
      const pool = shuffle(
        Array.from({ length: max }, (_, j) => j + 1).filter((v) => v !== k),
        rand,
      ).slice(0, GAME.math.choices - 1);
      return { n: k, pic: COUNT_PICS[Math.floor(rand() * COUNT_PICS.length)], options: shuffle([k, ...pool], rand) };
    });
  },
  instruction: () => ["count_q"],
  correctVoice: (it) => V.numThereAre(it.n),
  itemId: (it) => String(it.n),
  View({ item, assist, locked, onAnswer }) {
    return (
      <div className="flex flex-col items-center gap-10">
        <div className="flex max-w-[44rem] flex-wrap justify-center gap-4 text-7xl" data-testid="count-pics">
          {Array.from({ length: item.n }, (_, i) => (
            <span key={i} className="anim-pop" style={{ animationDelay: `${i * 80}ms` }}>
              {item.pic}
            </span>
          ))}
        </div>
        <ChoiceGrid
          size={130}
          assist={assist}
          locked={locked}
          onPick={(c) => onAnswer(c.correct)}
          choices={item.options.map((o) => ({ id: String(o), correct: o === item.n, content: <b>{o}</b> }))}
        />
      </div>
    );
  },
};
