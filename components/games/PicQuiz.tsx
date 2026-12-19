"use client";
// Letters E3: "letter X, like what? find the picture". Each round uses another word of the letter (S15).
import { GAME } from "@/config/game";
import { LETTER_ORDER } from "@/config/letters";
import { V } from "@/config/voice";
import { getVoice } from "@/lib/audio";
import { shuffle } from "@/lib/mission";
import ChoiceGrid from "./ChoiceGrid";
import type { GameModule } from "./types";
import { WordPic, wordsOf, type WordRef } from "./words";

interface Item {
  letter: string;
  word: WordRef;
  options: { letter: string; word: WordRef }[];
}

export const picQuiz: GameModule<Item> = {
  id: "picquiz",
  world: "letters",
  build(today, level, n, rand) {
    const mine = wordsOf(today);
    const others = LETTER_ORDER.filter((l) => l !== today);
    const count = level >= 2 ? GAME.letters.distractors : GAME.letters.distractors - 1;
    return Array.from({ length: n }, (_, i) => {
      const word = mine[i % mine.length];
      const wrong = shuffle(others, rand)
        .slice(0, count)
        .map((l) => {
          const ws = wordsOf(l);
          return { letter: l, word: ws[Math.floor(rand() * ws.length)] };
        });
      return { letter: today, word, options: shuffle([{ letter: today, word }, ...wrong], rand) };
    });
  },
  instruction: (it) => [V.letterLikeQ(it.letter)],
  correctVoice: (it) => it.word.voice,
  itemId: (it) => it.letter,
  View({ item, assist, locked, onAnswer }) {
    return (
      <div className="flex flex-col items-center gap-10">
        <button
          type="button"
          className="text-[9rem] leading-none font-bold"
          onClick={() => getVoice().say(V.letterName(item.letter))}
          data-testid="target"
        >
          {item.letter}
        </button>
        <ChoiceGrid
          assist={assist}
          locked={locked}
          onPick={(c) => onAnswer(c.correct)}
          choices={item.options.map((o) => ({
            id: `${o.letter}${o.word.voice}`,
            correct: o.letter === item.letter,
            content: <WordPic pic={o.word.pic} />,
          }))}
        />
      </div>
    );
  },
};
