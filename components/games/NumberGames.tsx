"use client";
// Numbers world games: catch the number (E2), addition in pictures then digits (E3),
// connect dots 1→10 (E8), dice race (E9).
import { GAME } from "@/config/game";
import { COUNT_PICS } from "@/config/numbers";
import { DOT_SHAPES } from "@/config/shapes";
import { V } from "@/config/voice";
import { makeAddition, rollDie } from "@/lib/learning/math";
import { shuffle } from "@/lib/mission";
import Catch from "../engines/Catch";
import DiceRace from "../engines/DiceRace";
import Dots from "../engines/Dots";
import ChoiceGrid from "./ChoiceGrid";
import type { GameModule } from "./types";

const maxFor = (level: number) => [5, 7, 10][Math.min(2, Math.max(0, level - 1))];

// ---- E2 catch the number ----
interface CatchItem {
  n: number;
  level: number;
  runners: number[];
  first: boolean;
}
export const catchNumber: GameModule<CatchItem> = {
  id: "catch",
  world: "numbers",
  build(today, level, n, rand) {
    const t = Number(today);
    const max = Math.max(maxFor(level), t);
    return Array.from({ length: n }, (_, i) => {
      const k = i % 2 === 0 ? t : 1 + Math.floor(rand() * max);
      const others = shuffle(Array.from({ length: max }, (_, j) => j + 1).filter((v) => v !== k), rand).slice(0, GAME.letters.distractors);
      return { n: k, level, first: i === 0, runners: shuffle([k, ...others], rand) };
    });
  },
  instruction: (it) => (it.first ? ["catch_hint", V.numCatch(it.n)] : [V.numCatch(it.n)]),
  correctVoice: (it) => V.numSay(it.n),
  itemId: (it) => String(it.n),
  View({ item, assist, locked, onAnswer }) {
    return (
      <Catch
        level={item.level}
        assist={assist}
        locked={locked}
        onPick={onAnswer}
        runners={item.runners.map((v, i) => ({ id: `${v}-${i}`, correct: v === item.n, content: <b>{v}</b> }))}
      />
    );
  },
};

// ---- E3 addition: pictures at level 1, digits once the level rises (accuracy ≥ math.unlockDigitsAtAccuracy) ----
interface AddItem {
  a: number;
  b: number;
  sum: number;
  options: number[];
  digits: boolean;
  pics: [string, string];
}
export const addition: GameModule<AddItem> = {
  id: "add",
  world: "numbers",
  // Order (S4): counting → addition in pictures → digits. Addition opens once counting levelled up.
  available: (s) => (s.gameLevels["numbers:count"]?.level ?? 1) >= 2,
  build: (_today, level, n, rand) =>
    Array.from({ length: n }, () => {
      const p = makeAddition(rand);
      const [x, y] = shuffle(COUNT_PICS, rand);
      return { ...p, digits: level >= 2, pics: [x, y] as [string, string] };
    }),
  instruction: (it) => [V.plus(it.a, it.b)],
  correctVoice: (it) => V.plusAns(it.a, it.b),
  itemId: (it) => `${it.a}+${it.b}`,
  skill: () => ({ skill: "none" }),
  View({ item, assist, locked, onAnswer }) {
    const group = (k: number, pic: string) => (
      <span className="flex max-w-[16rem] flex-wrap justify-center gap-1 text-6xl">
        {Array.from({ length: k }, (_, i) => (
          <span key={i}>{pic}</span>
        ))}
      </span>
    );
    return (
      <div className="flex flex-col items-center gap-10" data-testid="addition" data-digits={item.digits}>
        <div className="flex items-center gap-8 text-8xl font-bold" dir="ltr">
          {item.digits ? <b>{item.a}</b> : group(item.a, item.pics[0])}
          <span>+</span>
          {item.digits ? <b>{item.b}</b> : group(item.b, item.pics[1])}
        </div>
        <ChoiceGrid
          size={130}
          assist={assist}
          locked={locked}
          onPick={(c) => onAnswer(c.correct)}
          choices={item.options.map((o) => ({ id: String(o), correct: o === item.sum, content: <b>{o}</b> }))}
        />
      </div>
    );
  },
};

// ---- E8 connect the dots 1 → 10 ----
interface DotsItem {
  shape: string;
}
export const dotsNumbers: GameModule<DotsItem> = {
  id: "dots",
  world: "numbers",
  length: () => GAME.dots.rounds,
  build: (_t, _l, n, rand) => shuffle(DOT_SHAPES, rand).slice(0, n).map((s) => ({ shape: s.id })),
  instruction: () => ["dots_hint"],
  itemId: (it) => it.shape,
  skill: () => ({ skill: "none" }),
  View({ item, assist, locked, onAnswer }) {
    const shape = DOT_SHAPES.find((s) => s.id === item.shape)!;
    return (
      <Dots
        shape={shape}
        labels={shape.points.map((_, i) => String(i + 1))}
        dotVoice={(i) => V.numSay(i + 1)}
        assist={assist}
        locked={locked}
        onWrong={() => onAnswer(false)}
        onDone={() => onAnswer(true)}
      />
    );
  },
};

// ---- E9 dice race ----
interface DiceItem {
  start: number;
  roll: number;
}
export const diceRace: GameModule<DiceItem> = {
  id: "dice",
  world: "numbers",
  build(_t, level, n, rand) {
    let at = 0;
    return Array.from({ length: n }, () => {
      const roll = rollDie(rand, level);
      const it = { start: at, roll };
      at = (at + roll) % GAME.dice.boardCells;
      return it;
    });
  },
  instruction: () => ["dice_roll"],
  itemId: (it) => String(it.roll),
  View({ item, assist, locked, heroId, onAnswer }) {
    return <DiceRace start={item.start} roll={item.roll} heroId={heroId} numVoice={V.numSay} assist={assist} locked={locked} onAnswer={onAnswer} />;
  },
};
