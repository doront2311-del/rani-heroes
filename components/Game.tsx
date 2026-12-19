"use client";
// Root of Rani's game: data provider + a small screen state machine.
// start → hello + grip → city → world (today's item) → mission → reward → world/city.
import { useCallback, useMemo, useState } from "react";
import { LETTER_ORDER } from "@/config/letters";
import { NUMBER_ORDER } from "@/config/numbers";
import type { Place } from "@/config/voice";
import { getVoice } from "@/lib/audio";
import { newId, track } from "@/lib/events";
import { EN_CATEGORIES } from "@/config/english";
import { dayOf, pickCategory, pickToday, recommendWriting } from "@/lib/learning";
import { seeded } from "@/lib/mission";
import { now } from "@/lib/time";
import { GameDataProvider, useGameData } from "./data";
import { GAME } from "@/config/game";
import { gamesForVisit, type AnyGame, type World } from "./games";
import { nextTrack } from "./games/TrackGames";
import MissionFrame from "./mission/MissionFrame";
import City from "./screens/City";
import Intro from "./screens/Intro";
import Start from "./screens/Start";
import WorldScreen from "./screens/WorldScreen";
import HomeButton from "./ui/HomeButton";

type Screen =
  | { name: "start" }
  | { name: "intro" }
  | { name: "city" }
  | { name: "world"; world: World; item: string; games: AnyGame[] }
  | { name: "mission"; world: World; item: string; game: AnyGame; games: AnyGame[] }
  | { name: "place"; place: "shop" | "album" };

const WORLDS: readonly string[] = ["letters", "numbers", "english", "track"];

const ORDERS: Record<World, readonly string[]> = {
  letters: LETTER_ORDER,
  numbers: NUMBER_ORDER.map(String),
  english: [],
  track: [],
};

export default function Game() {
  return (
    <GameDataProvider>
      <GameScreens />
    </GameDataProvider>
  );
}

function GameScreens() {
  const data = useGameData();
  const { state, progress } = data;
  const [screen, setScreen] = useState<Screen>({ name: "start" });
  const rand = useMemo(() => seeded(now()), []);
  const heroId = state.activeHero;

  const toCity = useCallback(() => setScreen({ name: "city" }), []);

  const start = () => {
    track("session_started", { session_id: newId(), hero_id: heroId });
    setScreen({ name: "intro" });
  };

  const enterPlace = (p: Place) => {
    if (WORLDS.includes(p)) {
      const world = p as World;
      track("world_entered", { world });
      const today = dayOf(now());
      const order = ORDERS[world];
      const item =
        world === "english"
          ? pickCategory(EN_CATEGORIES.map((c) => ({ id: c.id, words: c.words.map((w) => w.id) })), world, progress, today)
          : world === "track"
            ? nextTrack(state.trackCleared)
            : pickToday(order, world, progress, today);
      const all = typeof location !== "undefined" && new URLSearchParams(location.search).has("allgames");
      setScreen({ name: "world", world, item, games: gamesForVisit(world, state, rand, GAME.world.iconsPerVisit, all) });
    } else setScreen({ name: "place", place: p as "shop" | "album" });
  };

  const level = (world: World, game: AnyGame) => state.gameLevels[`${world}:${game.id}`]?.level ?? 1;

  return (
    <main
      className={`relative h-full w-full overflow-hidden ${state.settings.reduceMotion ? "reduce-motion" : ""}`}
      data-testid="game-root"
      data-ready={data.ready}
      data-coins={state.coins}
    >
      {screen.name === "start" && <Start heroId={heroId} onStart={start} />}
      {screen.name === "intro" && <Intro heroId={heroId} onDone={toCity} />}
      {screen.name === "city" && <City heroId={heroId} coins={state.coins} golden={{}} onEnter={enterPlace} />}
      {screen.name === "world" && (
        <WorldScreen
          world={screen.world}
          games={screen.games}
          todayItem={screen.item}
          heroId={heroId}
          recommended={recommendWriting(state.lastWriteDay, dayOf(now())) ? "trace" : undefined}
          onHome={toCity}
          onPlay={(game) => setScreen({ ...screen, name: "mission", game })}
        />
      )}
      {screen.name === "mission" && (
        <MissionFrame
          game={screen.game}
          todayItem={screen.item}
          level={level(screen.world, screen.game)}
          golden={false}
          heroId={heroId}
          rand={rand}
          onFinish={(r) => {
            const ts = now();
            void data.finishMission({
              missionId: r.missionId,
              world: screen.world,
              game: screen.game.id,
              level: level(screen.world, screen.game),
              golden: false,
              accuracy: r.accuracy,
              stars: r.stars,
              outcomes: r.outcomes,
              ts,
              day: dayOf(ts),
            });
            setScreen({ name: "world", world: screen.world, item: screen.item, games: screen.games });
          }}
          onAbandon={() => {
            getVoice().stop();
            toCity();
          }}
        />
      )}
      {screen.name === "place" && (
        <div className="flex h-full w-full items-center justify-center text-[10rem]" data-testid={`place-${screen.place}-screen`}>
          <HomeButton onHome={toCity} />
          {screen.place === "shop" ? "🛒" : "📒"}
        </div>
      )}
      <div className="rotate-hint absolute inset-0 z-50 items-center justify-center bg-slate-900 text-6xl">⟲</div>
    </main>
  );
}
