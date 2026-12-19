import type { FC } from "react";
import type { GameId } from "@/config/voice";
import type { Assist } from "@/lib/mission";
import type { SavedState } from "@/lib/store/schema";

export type World = "letters" | "numbers" | "english" | "track";

export interface ItemViewProps<T> {
  item: T;
  assist: Assist;
  /** Report an answer. Wrong answers never take anything away. `note` = a voice key said first (e.g. a gentle hint). */
  onAnswer: (correct: boolean, note?: string, score?: number) => void;
  /** True between a correct answer and the next item. */
  locked: boolean;
  heroId: string;
}

export interface GameModule<T = unknown> {
  id: GameId;
  world: World;
  /** Build n mission items around today's item at a difficulty level (1..3). */
  build: (todayItem: string, level: number, n: number, rand: () => number) => T[];
  /** Voice keys played when an item starts (and again on "try again"). */
  instruction: (item: T) => string[];
  /** Voice key after a correct answer (teaches; praise is mixed in by the frame). */
  correctVoice?: (item: T) => string | undefined;
  itemId: (item: T) => string;
  /** What an item practices, for lib/learning. Default: recognition of itemId. */
  skill?: (item: T, level: number) => { skill: "recog" | "write" | "none"; unaided?: boolean };
  /** Star thresholds when items carry a score (default GAME.stars.byAccuracy). */
  starThresholds?: readonly [number, number, number];
  /** Offered only when this holds (e.g. addition after counting is solid). */
  available?: (s: SavedState) => boolean;
  /** Fixed number of items (else GAME.mission.items range). */
  length?: (level: number) => number;
  View: FC<ItemViewProps<T>>;
}
