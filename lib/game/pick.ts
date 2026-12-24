// Random choices for the games, kept pure apart from the random source (tested in tests/unit/pick.test.ts).
import { CONFIG } from "../config.ts";

export function shuffle<T>(a: readonly T[], rnd: () => number = Math.random): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}
const rand = () => Math.random();

/**
 * Distractors for a letter: half from the letters near it in the learning order (the ones he is
 * learning now), the rest from the whole alphabet, so the same pair does not keep coming back.
 */
export function distractorLetters(item: string, n: number): string[] {
  const order: readonly string[] = CONFIG.letters.order;
  const i = order.indexOf(item);
  const others = order.filter((c) => c !== item);
  const near = shuffle(others.filter((c) => Math.abs(order.indexOf(c) - i) <= 4));
  const out = near.slice(0, Math.ceil(n / 2));
  for (const c of shuffle(others)) if (out.length < n && !out.includes(c)) out.push(c);
  return shuffle(out);
}

/** Bubble slots across the play area; the target never takes the slot it had last time. */
export function layout(count: number, targetIndex: number, avoidSlot: number | null) {
  const slots = shuffle(Array.from({ length: count }, (_, i) => i));
  if (avoidSlot !== null && slots[targetIndex] === avoidSlot && count > 1) {
    const j = (targetIndex + 1) % count;
    [slots[targetIndex], slots[j]] = [slots[j], slots[targetIndex]];
  }
  return slots.map((slot) => ({ slot, jitter: rand() * 4 - 2, phase: rand() }));
}


export type PicRef = { ch: string; word: number };

/**
 * Pictures for "draw a line from the letter": `targets` different words of the letter, the rest
 * one picture each from different other letters, in random order.
 */
export function connectPictures(item: string, wordsOf: (ch: string) => number, total: number, targets: number, rnd: () => number = Math.random): PicRef[] {
  const own = shuffle(Array.from({ length: wordsOf(item) }, (_, i) => i), rnd).slice(0, targets).map((word) => ({ ch: item, word }));
  const others = distractorLetters(item, total - own.length).map((ch) => ({ ch, word: Math.floor(rnd() * wordsOf(ch)) }));
  return shuffle([...own, ...others], rnd);
}

export type DragRound = { pic: PicRef; letters: string[]; slot: number };

/**
 * "Drag the picture to its letter": `own` rounds show different words of the letter, the rest a
 * picture of another letter. Today's letter is always one of the choices. The other letters change
 * every round, and the right one never stays in the same place twice in a row.
 */
export function dragRounds(item: string, wordsOf: (ch: string) => number, total: number, own: number, choices: number): DragRound[] {
  const pics = connectPictures(item, wordsOf, total, own);
  let last: number | null = null;
  return pics.map((pic) => {
    const wrong = pic.ch === item
      ? distractorLetters(item, Math.max(2, choices - 1)).slice(0, choices - 1) // also with 2 letters: near and far ones
      : [item, ...distractorLetters(item, choices).filter((c) => c !== pic.ch).slice(0, choices - 2)];
    const all = [pic.ch, ...wrong];
    const pos = layout(choices, 0, last);
    const letters: string[] = Array(choices);
    all.forEach((ch, i) => { letters[pos[i].slot] = ch; });
    last = pos[0].slot;
    return { pic, letters, slot: last };
  });
}

/** Which words to look for on the sound board: random, all different. */
export const findOrder = (words: readonly number[], n: number) => shuffle(words).slice(0, n);

/** Word indexes for the rounds of a writing mission: the first is the recorded one, then others at random. */
export const writeWords = (count: number) => [0, ...shuffle(Array.from({ length: Math.max(0, count - 1) }, (_, i) => i + 1))];
