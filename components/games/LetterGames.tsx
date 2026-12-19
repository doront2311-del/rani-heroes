"use client";
// Letters world games on the shared engines: catch (E2), puzzle (E4), sound board (E5),
// drag picture to letter (E6), memory letter ↔ picture (E7).
import { GAME } from "@/config/game";
import { LETTERS, LETTER_ORDER } from "@/config/letters";
import { V } from "@/config/voice";
import { shuffle } from "@/lib/mission";
import Board from "../engines/Board";
import Catch from "../engines/Catch";
import DragMatch from "../engines/DragMatch";
import Memory from "../engines/Memory";
import Puzzle from "../engines/Puzzle";
import type { GameModule } from "./types";
import { WordPic, wordsOf, type WordRef } from "./words";

/** Other letters to mix in: ones near today's in the learning order (likely already met). */
export function otherLetters(today: string, count: number, rand: () => number): string[] {
  const idx = Math.max(0, LETTER_ORDER.indexOf(today));
  const near = LETTER_ORDER.slice(0, Math.max(idx + 4, count + 3)).filter((l) => l !== today);
  return shuffle(near, rand).slice(0, count);
}

const Glyph = ({ ch }: { ch: string }) => <b className="font-bold">{ch}</b>;

// ---- E2 catch the letter ----
interface CatchItem {
  letter: string;
  level: number;
  runners: string[];
  first: boolean;
}
export const catchLetter: GameModule<CatchItem> = {
  id: "catch",
  world: "letters",
  build: (today, level, n, rand) =>
    Array.from({ length: n }, (_, i) => ({
      letter: today,
      level,
      first: i === 0,
      runners: shuffle([today, ...otherLetters(today, GAME.letters.distractors - (level === 1 ? 1 : 0), rand)], rand),
    })),
  instruction: (it) => (it.first ? ["catch_hint", V.letterFind(it.letter)] : [V.letterFind(it.letter)]),
  correctVoice: (it) => V.letterName(it.letter),
  itemId: (it) => it.letter,
  View({ item, assist, locked, onAnswer }) {
    return (
      <Catch
        level={item.level}
        assist={assist}
        locked={locked}
        onPick={onAnswer}
        runners={item.runners.map((l, i) => ({ id: `${l}${i}`, correct: l === item.letter, content: <Glyph ch={l} /> }))}
      />
    );
  },
};

// ---- E4 puzzle ----
interface PuzzleItem {
  letter: string;
  scatter: [number, number][];
}
export const puzzleLetter: GameModule<PuzzleItem> = {
  id: "puzzle",
  world: "letters",
  length: () => GAME.puzzle.rounds,
  build: (today, _level, n, rand) =>
    Array.from({ length: n }, () => ({
      letter: today,
      scatter: LETTERS[today].strokes.map((_, i) => {
        const side = i % 2 === 0 ? -1 : 1;
        return [side * (55 + rand() * 15), (rand() - 0.5) * 50] as [number, number];
      }),
    })),
  instruction: (it) => [V.letterPuzzle(it.letter)],
  correctVoice: (it) => V.letterName(it.letter),
  itemId: (it) => it.letter,
  skill: () => ({ skill: "none" }),
  View({ item, locked, onAnswer }) {
    return <Puzzle strokes={LETTERS[item.letter].strokes} scatter={item.scatter} locked={locked} onDone={() => onAnswer(true)} />;
  },
};

// ---- E5 sound board ----
interface BoardItem {
  letter: string;
  words: WordRef[];
}
export const boardLetter: GameModule<BoardItem> = {
  id: "board",
  world: "letters",
  length: () => 1,
  build: (today) => [{ letter: today, words: wordsOf(today) }],
  instruction: (it) => ["board_hint", V.letterSound(it.letter)],
  itemId: (it) => it.letter,
  skill: () => ({ skill: "none" }),
  View({ item, locked, onAnswer }) {
    return (
      <div className="flex items-center gap-12">
        <span className="text-[10rem] font-bold">{item.letter}</span>
        <Board
          locked={locked}
          onDone={() => onAnswer(true)}
          tiles={item.words.map((w, i) => ({ id: String(i), content: <WordPic pic={w.pic} />, voice: [w.voice] }))}
        />
      </div>
    );
  },
};

// ---- E6 drag picture to its letter ----
interface DragItem {
  owner: string;
  word: WordRef;
  targets: string[];
  first: boolean;
}
export const dragLetter: GameModule<DragItem> = {
  id: "drag",
  world: "letters",
  build(today, _level, n, rand) {
    const other = otherLetters(today, 1, rand)[0];
    return Array.from({ length: n }, (_, i) => {
      const owner = i % 2 === 0 ? today : rand() < 0.5 ? today : other;
      const ws = wordsOf(owner);
      return { owner, word: ws[Math.floor(rand() * ws.length)], targets: shuffle([today, other], rand), first: i === 0 };
    });
  },
  instruction: (it) => (it.first ? ["drag_hint"] : []),
  correctVoice: (it) => it.word.voice,
  itemId: (it) => it.owner,
  View({ item, assist, locked, onAnswer }) {
    return (
      <DragMatch
        piece={<WordPic pic={item.word.pic} size="5rem" />}
        targets={item.targets.map((l) => ({ id: l, correct: l === item.owner, content: l }))}
        assist={assist}
        locked={locked}
        onAnswer={onAnswer}
      />
    );
  },
};

// ---- E7 memory letter ↔ picture ----
interface MemoryItem {
  letters: string[];
  words: WordRef[];
  order: string[];
}
export const memoryLetter: GameModule<MemoryItem> = {
  id: "memory",
  world: "letters",
  length: () => 1,
  build(today, level, _n, rand) {
    const k = GAME.memory.pairsByLevel[Math.min(2, Math.max(0, level - 1))];
    const letters = [today, ...otherLetters(today, k - 1, rand)];
    const words = letters.map((l) => {
      const ws = wordsOf(l);
      return ws[Math.floor(rand() * ws.length)];
    });
    const order = shuffle(letters.flatMap((l) => [`L${l}`, `P${l}`]), rand);
    return [{ letters, words, order }];
  },
  instruction: () => ["memory_hint"],
  itemId: (it) => it.letters[0],
  skill: () => ({ skill: "none" }),
  View({ item, locked, onAnswer }) {
    const wordOf = (l: string) => item.words[item.letters.indexOf(l)];
    return (
      <Memory
        locked={locked}
        onDone={() => onAnswer(true)}
        matchVoice={(l) => wordOf(l).voice}
        cards={item.order.map((id) => {
          const l = id.slice(1);
          return id[0] === "L"
            ? { id, pair: l, content: l, voice: V.letterName(l) }
            : { id, pair: l, content: <WordPic pic={wordOf(l).pic} size="4rem" /> };
        })}
      />
    );
  },
};
