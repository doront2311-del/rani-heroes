"use client";
// Root of Rani's game: data provider + a small screen state machine.
// start → hello + grip → city → world (today's item) → mission → reward → … →
// soft limit: "one more mission" → summary → shop or goodbye.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { EN_CATEGORIES } from "@/config/english";
import { GAME } from "@/config/game";
import { LETTER_ORDER } from "@/config/letters";
import { NUMBER_ORDER } from "@/config/numbers";
import type { Place } from "@/config/voice";
import { getVoice } from "@/lib/audio";
import { levelProgress } from "@/lib/economy";
import { newId, track } from "@/lib/events";
import { dayOf, pickCategory, pickToday, recommendWriting, unlocked, withOverrides, type ItemProgress } from "@/lib/learning";
import { seeded } from "@/lib/mission";
import { isGolden, overSoftLimit, tick } from "@/lib/session";
import type { SavedState } from "@/lib/store/schema";
import { setUpdateAllowed } from "@/lib/swUpdate";
import { now } from "@/lib/time";
import Album from "./Album";
import { GameDataProvider, useGameData } from "./data";
import { gamesForVisit, type AnyGame, type World } from "./games";
import { nextTrack } from "./games/TrackGames";
import MissionFrame from "./mission/MissionFrame";
import { GateDialog, GearButton } from "./parent/Gate";
import ParentScreen from "./parent/ParentScreen";
import City from "./screens/City";
import Intro from "./screens/Intro";
import Start from "./screens/Start";
import Summary from "./screens/Summary";
import WorldScreen from "./screens/WorldScreen";
import Dressing from "./shop/Dressing";
import Shop from "./shop/Shop";
import LevelUp from "./ui/LevelUp";

type Screen =
  | { name: "start" }
  | { name: "intro" }
  | { name: "city" }
  | { name: "world"; world: World; item: string; games: AnyGame[] }
  | { name: "mission"; world: World; item: string; game: AnyGame; games: AnyGame[] }
  | { name: "summary"; coins: number; stickers: string[] }
  | { name: "shop" }
  | { name: "dressing" }
  | { name: "album" }
  | { name: "parent"; back: "start" | "city"; sessionActive: boolean };

const WORLDS: readonly World[] = ["letters", "numbers", "english", "track"];

/** Learning order of a world after the parent's overrides (letters opened early or closed). */
function orderFor(world: "letters" | "numbers", state: SavedState): string[] {
  return world === "letters"
    ? withOverrides(LETTER_ORDER, state.parent.openLetters, state.parent.closedLetters)
    : NUMBER_ORDER.map(String);
}

/** What a world teaches today (S10): review > weak > next new; tracks in order. */
function pickFor(world: World, progress: Record<string, ItemProgress>, state: SavedState, today: string): string {
  if (world === "english") {
    return pickCategory(EN_CATEGORIES.map((c) => ({ id: c.id, words: c.words.map((w) => w.id) })), world, progress, today);
  }
  if (world === "track") return nextTrack(state.trackCleared);
  return pickToday(orderFor(world, state), world, progress, today);
}

/** Another item for a golden mission the parent wants replaced (S11). */
function otherGolden(world: World, current: string | undefined, progress: Record<string, ItemProgress>, state: SavedState, rand: () => number): string | undefined {
  const pool =
    world === "english" ? EN_CATEGORIES.map((c) => c.id) : world === "track" ? [] : unlocked(orderFor(world, state), world, progress);
  const others = pool.filter((x) => x !== current);
  return others.length ? others[Math.floor(rand() * others.length)] : undefined;
}

const param = (k: string) => (typeof location === "undefined" ? null : new URLSearchParams(location.search).get(k));

export default function Game() {
  return (
    <GameDataProvider>
      <GameScreens />
    </GameDataProvider>
  );
}

interface SessionInfo {
  id: string;
  startedAt: number;
  missions: number;
  /** Bolts earned this session. */
  coins: number;
  stickers: string[];
  /** The soft limit was reached. */
  last: boolean;
  /** Missions done when "one more mission" was said; the next finished mission ends the session. */
  announcedAt: number | null;
  /** Minutes the parent added to this session. */
  extraMin: number;
}

function GameScreens() {
  const data = useGameData();
  const { state, progress } = data;
  const [screen, setScreen] = useState<Screen>({ name: "start" });
  const [levelUp, setLevelUp] = useState<number | null>(null);
  const nearSaid = useRef(false);
  const rand = useMemo(() => seeded(now()), []);
  const heroId = state.activeHero;
  const stateRef = useRef(state);
  const screenRef = useRef(screen);
  useEffect(() => {
    stateRef.current = state;
    screenRef.current = screen;
  }, [state, screen]);

  // ---- session clock (S9): active time only; soft limit never stops a mission ----
  const session = useRef<SessionInfo | null>(null);
  /** Set when the mission just credited ends the session: the next tap goes to the summary. */
  const afterMission = useRef<Promise<void> | null>(null);
  const clock = useRef({ activeMs: 0, lastInputAt: 0 });

  const endSession = useCallback((reason: "soft_limit" | "idle" | "closed") => {
    const s = session.current;
    if (!s) return;
    track("session_ended", {
      session_id: s.id,
      duration_s: Math.round(clock.current.activeMs / 1000),
      missions: s.missions,
      reason,
    });
    session.current = null;
  }, []);

  useEffect(() => {
    const touch = () => (clock.current.lastInputAt = now());
    window.addEventListener("pointerdown", touch, true);
    const close = () => endSession("closed");
    window.addEventListener("pagehide", close);
    const id = setInterval(() => {
      if (!session.current) return;
      // Time on the parent screen is not Rani's play time and never ends his session.
      if (screenRef.current.name === "parent") {
        clock.current.lastInputAt = now();
        return;
      }
      const t = tick(clock.current, now(), 1000, document.visibilityState === "visible");
      clock.current = { activeMs: t.activeMs, lastInputAt: clock.current.lastInputAt };
      if (t.idle) {
        endSession("idle");
        getVoice().stop();
        setScreen({ name: "start" });
        return;
      }
      const limitMin = (Number(param("sessionsec")) / 60 || stateRef.current.settings.sessionMin) + session.current.extraMin;
      if (!session.current.last && overSoftLimit(t.activeMs, limitMin)) {
        session.current.last = true;
        // Announce now unless a mission is running; then it's announced when that mission ends.
        if (screenRef.current.name !== "mission") {
          session.current.announcedAt = session.current.missions;
          getVoice().say("last_mission", { interrupt: false });
        }
      }
    }, 1000);
    return () => {
      clearInterval(id);
      window.removeEventListener("pointerdown", touch, true);
      window.removeEventListener("pagehide", close);
    };
  }, [endSession]);

  const toCity = useCallback(() => {
    // After the session ended (summary → shop → home), the next play starts a new session.
    if (!session.current) {
      setScreen({ name: "start" });
      return;
    }
    setScreen({ name: "city" });
    // Once a session, when the bar is almost full: "a little more and the hero levels up!"
    const st = stateRef.current;
    if (!nearSaid.current && levelProgress(st.heroes[st.activeHero]?.stars ?? 0).near) {
      nearSaid.current = true;
      getVoice().say("level_near", { interrupt: false });
    }
  }, []);

  const start = () => {
    const id = newId();
    session.current = { id, startedAt: now(), missions: 0, coins: 0, stickers: [], last: false, announcedAt: null, extraMin: 0 };
    clock.current = { activeMs: 0, lastInputAt: now() };
    nearSaid.current = false;
    track("session_started", { session_id: id, hero_id: heroId });
    // Golden missions for today (S1), one per world.
    void data.ensureGolden(dayOf(now()), (w) => pickFor(w as World, progress, state, dayOf(now())), openWorlds);
    setScreen({ name: "intro" });
  };

  // A waiting release may take over only on the start screen (never mid-session).
  useEffect(() => setUpdateAllowed(screen.name === "start"), [screen.name]);

  const openWorlds = WORLDS.filter((w) => !state.parent.closedWorlds.includes(w));
  const [gateFor, setGateFor] = useState<"start" | "city" | null>(null);

  const extendSession = () => {
    const s = session.current;
    if (!s) return;
    s.extraMin += GAME.session.extendMin;
    // Not "last" any more unless the new limit is also reached; a said "one more mission" is taken back.
    s.last = false;
    s.announcedAt = null;
  };

  const replaceGolden = (world: string) => {
    void data.change((s) => {
      const item = otherGolden(world as World, s.golden.items[world], progress, s, rand);
      if (!item || !s.golden.day) return null;
      return { state: { ...s, golden: { ...s.golden, items: { ...s.golden.items, [world]: item }, done: s.golden.done.filter((w) => w !== world) } } };
    });
  };

  const goldenPending = (w: World) => !!state.golden.items[w] && !state.golden.done.includes(w) && state.golden.day !== "";

  const enterPlace = (p: Place) => {
    if ((WORLDS as readonly string[]).includes(p)) {
      const world = p as World;
      track("world_entered", { world });
      const item = goldenPending(world) ? state.golden.items[world] : pickFor(world, progress, state, dayOf(now()));
      setScreen({ name: "world", world, item, games: gamesForVisit(world, state, rand, GAME.world.iconsPerVisit, param("allgames") !== null) });
    } else setScreen(p === "shop" ? { name: "shop" } : { name: "album" });
  };

  const level = (world: World, game: AnyGame) => state.gameLevels[`${world}:${game.id}`]?.level ?? 1;
  const closeLevelUp = useCallback(() => setLevelUp(null), []);

  const finishSession = async () => {
    const s = session.current;
    if (s) {
      const { levelUp: lv } = await data.endSession(s.id);
      if (lv) setLevelUp(lv);
    }
    setScreen({ name: "summary", coins: s?.coins ?? 0, stickers: [...(s?.stickers ?? [])] });
  };

  const golden: Partial<Record<Place, boolean>> = Object.fromEntries(WORLDS.map((w) => [w, goldenPending(w)]));

  return (
    <main
      className={`relative h-full w-full overflow-hidden ${state.settings.reduceMotion ? "reduce-motion" : ""}`}
      data-testid="game-root"
      data-ready={data.ready}
      data-coins={state.coins}
    >
      {screen.name === "start" && <Start onStart={start} />}
      {screen.name === "intro" && <Intro heroId={heroId} onDone={toCity} />}
      {screen.name === "city" && <City coins={state.coins} golden={golden} closed={state.parent.closedWorlds} onEnter={enterPlace} />}
      {(screen.name === "start" || screen.name === "city") && !gateFor && <GearButton onOpen={() => setGateFor(screen.name as "start" | "city")} />}
      {gateFor && (
        <GateDialog
          onCancel={() => setGateFor(null)}
          onPass={() => {
            getVoice().stop();
            setScreen({ name: "parent", back: gateFor, sessionActive: session.current !== null });
            setGateFor(null);
          }}
        />
      )}
      {screen.name === "parent" && (
        <ParentScreen
          sessionActive={screen.sessionActive}
          onClose={() => setScreen(screen.back === "city" && session.current ? { name: "city" } : { name: "start" })}
          onExtend={extendSession}
          onReplaceGolden={replaceGolden}
          onCleared={() => {
            session.current = null;
            setScreen({ name: "start" });
          }}
        />
      )}
      {screen.name === "world" && (
        <WorldScreen
          world={screen.world}
          games={screen.games}
          todayItem={screen.item}
          golden={isGolden(state.golden, screen.world, screen.item)}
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
          golden={isGolden(state.golden, screen.world, screen.item)}
          heroId={heroId}
          rand={rand}
          onFinish={(r) => {
            // Credit now (reward screen just shown): a tap on Home or going idle never loses it.
            const ts = now();
            const golden = isGolden(state.golden, screen.world, screen.item);
            const saved = data
              .finishMission({
                missionId: r.missionId,
                world: screen.world,
                todayItem: screen.item,
                game: screen.game.id,
                level: level(screen.world, screen.game),
                golden,
                accuracy: r.accuracy,
                stars: r.stars,
                outcomes: r.outcomes,
                ts,
                day: dayOf(ts),
              })
              .then(({ levelUp: lv, newStickers }) => {
                if (lv) setLevelUp(lv);
                if (newStickers.length) {
                  session.current?.stickers.push(...newStickers);
                  getVoice().say("sticker", { interrupt: false });
                }
              });
            afterMission.current = null;
            const s = session.current;
            if (s) {
              s.missions += 1;
              s.coins += r.coins;
              if (s.announcedAt !== null && s.missions > s.announcedAt) {
                // This was the last mission: the summary comes next (after the save, for its stickers).
                afterMission.current = saved;
                return;
              }
              if (s.last && s.announcedAt === null) {
                // The limit came during this mission: one more mission, then rest.
                s.announcedAt = s.missions;
                getVoice().say("last_mission", { interrupt: false });
              }
            }
          }}
          onContinue={() => {
            const end = afterMission.current;
            afterMission.current = null;
            if (end) void end.then(finishSession);
            else setScreen({ name: "world", world: screen.world, item: screen.item, games: screen.games });
          }}
          onAbandon={() => {
            getVoice().stop();
            // Home on the reward screen of the last mission still ends the session with its summary.
            const end = afterMission.current;
            afterMission.current = null;
            if (end) void end.then(finishSession);
            else toCity();
          }}
        />
      )}
      {screen.name === "summary" && (
        <Summary
          coins={screen.coins}
          stickers={screen.stickers}
          onShop={() => {
            endSession("soft_limit");
            setScreen({ name: "shop" });
          }}
          onBye={() => {
            endSession("soft_limit");
            getVoice().say("session_end");
            setScreen({ name: "start" });
          }}
        />
      )}
      {screen.name === "shop" && <Shop onHome={toCity} onDress={() => setScreen({ name: "dressing" })} />}
      {screen.name === "dressing" && <Dressing onBack={() => setScreen({ name: "shop" })} />}
      {screen.name === "album" && <Album onHome={toCity} />}
      {levelUp && <LevelUp level={levelUp} onDone={closeLevelUp} />}
      <div className="rotate-hint absolute inset-0 z-50 items-center justify-center bg-slate-900 text-6xl">⟲</div>
    </main>
  );
}
