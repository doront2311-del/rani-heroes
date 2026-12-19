"use client";
// Writing games (E1) for letters and numbers. Each round: dots → see-through → blank (GAME.trace.stagePlan).
// Letters: every round says the name, the sound and another word, with its picture in the corner (S3, S15).
import { GAME } from "@/config/game";
import { LETTERS } from "@/config/letters";
import { COUNT_PICS, NUMBERS } from "@/config/numbers";
import { V } from "@/config/voice";
import type { TraceLevel } from "@/lib/trace";
import { stageFor, type Stage } from "@/lib/trace/plan";
import TraceBoard from "./TraceBoard";
import type { GameModule } from "./types";

interface Item {
  id: string;
  round: number;
  stage: Stage;
  level: TraceLevel;
}

const lvl = (n: number) => Math.min(3, Math.max(1, n)) as TraceLevel;

function rounds(id: string, level: number, n: number): Item[] {
  return Array.from({ length: n }, (_, round) => ({ id, round, stage: stageFor(round, n, GAME.trace.stagePlan), level: lvl(level) }));
}

function Corner({ pic }: { pic: string }) {
  return (
    <span className="absolute -top-2 -left-36 text-8xl" data-testid="corner-pic">
      {pic}
    </span>
  );
}

export const traceLetter: GameModule<Item> = {
  id: "trace",
  world: "letters",
  length: () => GAME.letters.writeReps,
  build: (today, level, n) => rounds(today, level, n),
  instruction(it) {
    const words = LETTERS[it.id].words;
    if (it.round === 0) return [V.letterIntro(it.id), V.letterSound(it.id)];
    return [V.letterAgain(it.id), V.letterSound(it.id), V.letterLike(it.id, it.round % words.length)];
  },
  itemId: (it) => it.id,
  skill: (it) => ({ skill: "write", unaided: it.stage === "blank" && it.level === 3 }),
  View({ item, assist, locked, onAnswer }) {
    const def = LETTERS[item.id];
    return (
      <div className="relative">
        <Corner pic={def.words[item.round % def.words.length].pic} />
        <TraceBoard key={item.round} strokes={def.strokes} itemId={item.id} stage={item.stage} level={item.level} assist={assist} locked={locked} onAnswer={onAnswer} />
      </div>
    );
  },
};

export const traceNumber: GameModule<Item> = {
  id: "trace",
  world: "numbers",
  length: () => GAME.letters.writeReps,
  build: (today, level, n) => rounds(today, level, n),
  instruction: (it) => [it.round === 0 ? V.numIntro(Number(it.id)) : V.numAgain(Number(it.id))],
  itemId: (it) => it.id,
  skill: (it) => ({ skill: "write", unaided: it.stage === "blank" && it.level === 3 }),
  View({ item, assist, locked, onAnswer }) {
    const n = Number(item.id);
    return (
      <div className="relative">
        <span className="absolute top-0 -left-40 flex w-32 flex-wrap gap-1 text-4xl" data-testid="corner-pic">
          {Array.from({ length: n }, (_, i) => (
            <span key={i}>{COUNT_PICS[(n - 1) % COUNT_PICS.length]}</span>
          ))}
        </span>
        <TraceBoard key={item.round} strokes={NUMBERS[n].strokes} itemId={item.id} stage={item.stage} level={item.level} assist={assist} locked={locked} onAnswer={onAnswer} />
      </div>
    );
  },
};
