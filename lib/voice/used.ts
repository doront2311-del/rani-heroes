// The voice keys the current game plays. tests/unit/voice.test.ts checks each has a file.
import { LETTERS, lk } from "../content/letters.ts";
import { HERO_ROSTER } from "../content/heroes.ts";
import { NEW_LINE_KEYS } from "./lines.ts";

export const LEGACY_KEYS_USED = [
  "try_again", "hint", "task_done", "shop_hi", "buy_ok", "buy_no", "wear_on", "wear_off", "session_end",
  ...[0, 1, 2, 3, 4, 5].map((i) => `praise_${i}`),
];

export function usedVoiceKeys(): string[] {
  const keys = new Set<string>([...LEGACY_KEYS_USED, ...NEW_LINE_KEYS]);
  for (const g of LETTERS) {
    const k = lk(g.ch);
    for (const s of ["intro", "find", "name", "like_q", "like"]) keys.add(`${k}_${s}`);
    keys.add(`w_${k}`);
  }
  // Only the 4 heroes in the game need their lines now.
  const others = ["sufa", "nitzotz", "magneta", "til", "tzvi", "zarkor"].filter((h) => !HERO_ROSTER.includes(h as never));
  for (const h of others) for (const p of ["hello_", "hero_", "herobuy_"]) keys.delete(p + h);
  return [...keys];
}
