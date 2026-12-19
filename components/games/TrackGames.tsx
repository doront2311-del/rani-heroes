"use client";
// Speed track world (S6): tracks in order, mazes, connect-the-dots shapes.
import { GAME } from "@/config/game";
import { DOT_SHAPES } from "@/config/shapes";
import { TRACKS } from "@/config/tracks";
import { shuffle } from "@/lib/mission";
import Dots from "../engines/Dots";
import TrackRun from "../engines/TrackRun";
import type { GameModule } from "./types";

interface TrackItem {
  id: number;
}

/** Today's item in the track world is the next track to clear (as a string id). */
export function nextTrack(cleared: number): string {
  return String(Math.min(TRACKS.length, cleared + 1));
}

const run = (id: "track" | "maze", pick: (today: number) => number, voice: string): GameModule<TrackItem> => ({
  id,
  world: "track",
  length: () => 1,
  starThresholds: GAME.track.starThresholds,
  build: (today) => [{ id: pick(Number(today) || 1) }],
  instruction: () => [voice],
  itemId: (it) => String(it.id),
  skill: () => ({ skill: "none" }),
  View({ item, locked, heroId, onAnswer }) {
    return <TrackRun def={TRACKS[item.id - 1]} heroId={heroId} locked={locked} onDone={(acc) => onAnswer(true, undefined, acc)} />;
  },
});

export const trackGame = run("track", (t) => t, "track_go");
const firstMaze = TRACKS.find((x) => x.kind === "maze")!.id;
/** The newest maze that is open (the first maze until one is reached). */
export const mazeGame = run(
  "maze",
  (t) => {
    const open = TRACKS.filter((x) => x.kind === "maze" && x.id <= t);
    return (open[open.length - 1] ?? TRACKS.find((x) => x.kind === "maze")!).id;
  },
  "maze_go",
);
// Mazes appear only once the track order reaches the first maze.
mazeGame.available = (s) => s.trackCleared + 1 >= firstMaze;

export const dotsShapes: GameModule<{ shape: string }> = {
  id: "dots",
  world: "track",
  length: () => GAME.dots.rounds,
  build: (_t, _l, n, rand) => shuffle(DOT_SHAPES, rand).slice(0, n).map((s) => ({ shape: s.id })),
  instruction: () => ["dots_shape_go"],
  itemId: (it) => it.shape,
  skill: () => ({ skill: "none" }),
  View({ item, assist, locked, onAnswer }) {
    const shape = DOT_SHAPES.find((s) => s.id === item.shape)!;
    return (
      <Dots
        shape={shape}
        labels={shape.points.map(() => null)}
        showNext
        assist={assist}
        locked={locked}
        onWrong={() => onAnswer(false)}
        onDone={() => onAnswer(true)}
      />
    );
  },
};
