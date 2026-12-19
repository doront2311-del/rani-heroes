// Words for a letter: the built-in ones (recorded) plus words the parent added on the
// tablet (S19, spoken with TTS until recorded). Missions read this when they are built.
import { LETTERS } from "@/config/letters";
import { V } from "@/config/voice";
import { ttsLine } from "@/lib/audio/queue";
import type { CustomWord } from "@/lib/store/schema";

export interface WordRef {
  pic: string;
  /** "<letter>, like <word>". */
  voice: string;
}

let custom: readonly CustomWord[] = [];

/** Called by the data provider whenever the saved words change. */
export function setCustomWords(words: readonly CustomWord[]): void {
  custom = words;
}

export function wordsOf(letter: string): WordRef[] {
  const def = LETTERS[letter];
  if (!def) return [];
  return [
    ...def.words.map((w, i) => ({ pic: w.pic, voice: V.letterLike(letter, i) })),
    ...custom.filter((w) => w.letter === letter).map((w) => ({ pic: w.pic, voice: ttsLine(`${def.name}, כְּמוֹ ${w.say}`) })),
  ];
}

export const isPhoto = (pic: string) => pic.startsWith("data:image/");

/** An emoji, or a parent's photo. */
export function WordPic({ pic, size = "6rem" }: { pic: string; size?: string }) {
  if (isPhoto(pic)) {
    // eslint-disable-next-line @next/next/no-img-element -- local data URL, no optimisation possible
    return <img src={pic} alt="" style={{ width: size, height: size }} className="rounded-xl object-cover" draggable={false} />;
  }
  return <>{pic}</>;
}
