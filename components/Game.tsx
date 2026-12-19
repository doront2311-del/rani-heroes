"use client";
// Root of Rani's game: a small screen state machine.
// Phase 2: start → hello + grip → city → world → mission → reward → world/city.
import { useCallback, useMemo, useState } from "react";
import { FREE_HERO } from "@/config/heroes";
import { LETTER_ORDER } from "@/config/letters";
import { NUMBER_ORDER } from "@/config/numbers";
import type { Place } from "@/config/voice";
import { getVoice } from "@/lib/audio";
import { now } from "@/lib/time";
import { newId, track } from "@/lib/events";
import { seeded } from "@/lib/mission";
import type { AnyGame, World } from "./games";
import MissionFrame from "./mission/MissionFrame";
import City from "./screens/City";
import Intro from "./screens/Intro";
import Start from "./screens/Start";
import WorldScreen from "./screens/WorldScreen";
import { DEFAULT_SETTINGS, SettingsContext } from "./settings";
import HomeButton from "./ui/HomeButton";

type Screen =
  | { name: "start" }
  | { name: "intro" }
  | { name: "city" }
  | { name: "world"; world: World }
  | { name: "mission"; world: World; game: AnyGame }
  | { name: "place"; place: "shop" | "album" };

const WORLDS: readonly string[] = ["letters", "numbers", "english", "track"];

/** Today's item per world. Phase 4 replaces this with lib/learning. */
function todayItemFor(world: World): string {
  if (world === "letters") return LETTER_ORDER[0];
  if (world === "numbers") return String(NUMBER_ORDER[0]);
  return "";
}

export default function Game() {
  const [screen, setScreen] = useState<Screen>({ name: "start" });
  const [coins, setCoins] = useState(0);
  const heroId = FREE_HERO;
  const rand = useMemo(() => seeded(now()), []);
  const settings = DEFAULT_SETTINGS;

  const toCity = useCallback(() => setScreen({ name: "city" }), []);

  const start = () => {
    track("session_started", { session_id: newId(), hero_id: heroId });
    setScreen({ name: "intro" });
  };

  const enterPlace = (p: Place) => {
    if (WORLDS.includes(p)) {
      track("world_entered", { world: p });
      setScreen({ name: "world", world: p as World });
    } else setScreen({ name: "place", place: p as "shop" | "album" });
  };

  return (
    <SettingsContext.Provider value={settings}>
      <main
        className={`relative h-full w-full overflow-hidden ${settings.reduceMotion ? "reduce-motion" : ""}`}
        data-testid="game-root"
        data-coins={coins}
      >
        {screen.name === "start" && <Start heroId={heroId} onStart={start} />}
        {screen.name === "intro" && <Intro heroId={heroId} onDone={toCity} />}
        {screen.name === "city" && <City heroId={heroId} golden={{}} onEnter={enterPlace} />}
        {screen.name === "world" && (
          <WorldScreen
            world={screen.world}
            todayItem={todayItemFor(screen.world)}
            heroId={heroId}
            onHome={toCity}
            onPlay={(game) => setScreen({ name: "mission", world: screen.world, game })}
          />
        )}
        {screen.name === "mission" && (
          <MissionFrame
            game={screen.game}
            todayItem={todayItemFor(screen.world)}
            level={1}
            golden={false}
            heroId={heroId}
            rand={rand}
            onFinish={(r) => {
              setCoins((c) => c + r.coins);
              setScreen({ name: "world", world: screen.world });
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
    </SettingsContext.Provider>
  );
}
