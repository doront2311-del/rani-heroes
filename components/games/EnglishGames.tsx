"use client";
// English world (S5): a category is a mission. Pictures and voice only, never English letters.
// Sound board (E5), Where is the X? (E3), catch the picture (E2), memory picture ↔ sound (E7).
import { GAME } from "@/config/game";
import { EN_CATEGORIES, EN_WORDS, type EnWord } from "@/config/english";
import { V } from "@/config/voice";
import { shuffle } from "@/lib/mission";
import Board from "../engines/Board";
import Catch from "../engines/Catch";
import Memory from "../engines/Memory";
import ChoiceGrid from "./ChoiceGrid";
import type { GameModule } from "./types";

const cat = (id: string) => EN_CATEGORIES.find((c) => c.id === id) ?? EN_CATEGORIES[0];
const word = (id: string) => EN_WORDS.find((w) => w.id === id)!;

/** n targets from the category (cycling), each with `k` other words of the same category as options. */
function rounds(catId: string, n: number, k: number, rand: () => number) {
  const words = shuffle(cat(catId).words, rand);
  return Array.from({ length: n }, (_, i) => {
    const w = words[i % words.length];
    const others = shuffle(words.filter((x) => x.id !== w.id), rand).slice(0, k);
    return { cat: catId, word: w.id, options: shuffle([w, ...others], rand).map((x) => x.id), first: i === 0 };
  });
}

interface Pick {
  cat: string;
  word: string;
  options: string[];
  first: boolean;
  level?: number;
}

export const boardEnglish: GameModule<{ cat: string }> = {
  id: "board",
  world: "english",
  length: () => 1,
  build: (today) => [{ cat: today }],
  instruction: (it) => [V.enCat(it.cat), "board_hint"],
  itemId: (it) => it.cat,
  skill: () => ({ skill: "none" }),
  View({ item, locked, onAnswer }) {
    return (
      <Board
        locked={locked}
        onDone={() => onAnswer(true)}
        tiles={cat(item.cat).words.map((w: EnWord) => ({ id: w.id, content: w.pic, voice: [V.enTeach(w.id)] }))}
      />
    );
  },
};

export const whereEnglish: GameModule<Pick> = {
  id: "where",
  world: "english",
  build: (today, level, n, rand) => rounds(today, n, level === 1 ? 2 : 3, rand),
  instruction: (it) => (it.first ? [V.enCat(it.cat), V.enWhere(it.word)] : [V.enWhere(it.word)]),
  correctVoice: (it) => V.enTeach(it.word),
  itemId: (it) => it.word,
  View({ item, assist, locked, onAnswer }) {
    return (
      <ChoiceGrid
        size={170}
        assist={assist}
        locked={locked}
        onPick={(c) => onAnswer(c.correct)}
        choices={item.options.map((id) => ({ id, correct: id === item.word, content: word(id).pic }))}
      />
    );
  },
};

export const catchEnglish: GameModule<Pick> = {
  id: "catch",
  world: "english",
  build: (today, level, n, rand) => rounds(today, n, GAME.letters.distractors, rand).map((r) => ({ ...r, level })),
  instruction: (it) => (it.first ? ["catch_hint", V.enWhere(it.word)] : [V.enWhere(it.word)]),
  correctVoice: (it) => V.enWord(it.word),
  itemId: (it) => it.word,
  View({ item, assist, locked, onAnswer }) {
    return (
      <Catch
        level={item.level ?? 1}
        assist={assist}
        locked={locked}
        onPick={onAnswer}
        runners={item.options.map((id) => ({ id, correct: id === item.word, content: word(id).pic }))}
      />
    );
  },
};

interface MemItem {
  words: string[];
  order: string[];
}
export const memoryEnglish: GameModule<MemItem> = {
  id: "memory",
  world: "english",
  length: () => 1,
  build(today, level, _n, rand) {
    const k = GAME.memory.pairsByLevel[Math.min(2, Math.max(0, level - 1))];
    const words = shuffle(cat(today).words, rand).slice(0, k).map((w) => w.id);
    return [{ words, order: shuffle(words.flatMap((w) => [`P${w}`, `S${w}`]), rand) }];
  },
  instruction: () => ["memory_hint"],
  itemId: (it) => it.words[0],
  skill: () => ({ skill: "none" }),
  View({ item, locked, onAnswer }) {
    return (
      <Memory
        locked={locked}
        onDone={() => onAnswer(true)}
        matchVoice={(w) => V.enTeach(w)}
        cards={item.order.map((id) => {
          const w = id.slice(1);
          // sound card: shows a speaker and says the English word when turned
          return id[0] === "P" ? { id, pair: w, content: word(w).pic } : { id, pair: w, content: "🔊", voice: V.enWord(w) };
        })}
      />
    );
  },
};
