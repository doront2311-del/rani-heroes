"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { loadState, logEvent, saveState } from "@/lib/storage";
import { ensureGolden, type GameState } from "@/lib/game/state";
import { localDay } from "@/lib/time";
import { CONFIG } from "@/lib/config";
import { say, stopVoice, unlockAudio } from "@/lib/audio";
import { GameCtx, type Screen, type Session } from "./GameContext";
import { Boot, Intro, Bye } from "./Boot";
import { City } from "./City";
import { LettersWorld } from "./LettersWorld";
import { Mission } from "./Mission";
import { Reward } from "./Reward";
import { Summary } from "./Summary";
import { Shop } from "./Shop";
import { Album } from "./Album";
import { Parent } from "./Parent";
import { Quiz, QuizPick } from "./Quiz";

const newSession = (): Session => ({ id: crypto.randomUUID(), activeSec: 0, missions: 0, coins: 0, practiced: [], missionsAtAnnounce: null });
const today = () => localDay(new Date());

export function Game() {
  const [state, setState] = useState<GameState | null>(null);
  const [screen, setScreen] = useState<Screen>({ name: "boot" });
  const [session, setSessionState] = useState<Session>(newSession);
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const lastActive = useRef(Date.now());
  const started = useRef(false);

  useEffect(() => { loadState().then((s) => setState(ensureGolden(s, today()))); }, []);

  const update = useCallback((fn: (s: GameState) => GameState) => {
    setState((prev) => {
      if (!prev) return prev;
      const next = fn(prev);
      saveState(next).catch(() => {});
      return next;
    });
  }, []);
  const setSession = useCallback((fn: (s: Session) => Session) => setSessionState(fn), []);

  const go = useCallback((s: Screen) => {
    stopVoice();
    if (s.name === "world") logEvent("world_entered", { world: "letters" });
    setScreen(s);
  }, []);

  // Active time counts only while the app is visible and touched recently; long idle ends the session.
  useEffect(() => {
    const touch = () => { lastActive.current = Date.now(); };
    window.addEventListener("pointerdown", touch, true);
    const t = setInterval(() => {
      if (!started.current || document.hidden) return;
      const idleMs = Date.now() - lastActive.current;
      if (idleMs > CONFIG.session.idleEndMin * 60_000) {
        endSession("idle");
        setScreen({ name: "boot" });
        return;
      }
      setSessionState((s) => ({ ...s, activeSec: s.activeSec + 1 }));
    }, 1000);
    return () => { window.removeEventListener("pointerdown", touch, true); clearInterval(t); };
  }, []);

  function endSession(reason: "soft_limit" | "idle" | "closed") {
    if (!started.current) return;
    const s = sessionRef.current;
    logEvent("session_ended", { session_id: s.id, duration_s: s.activeSec, missions: s.missions, reason });
    started.current = false;
  }

  function start() {
    unlockAudio();
    document.documentElement.requestFullscreen?.().catch(() => {});
    (window.screen.orientation as unknown as { lock?: (o: string) => Promise<void> })?.lock?.("landscape").catch(() => {});
    const s = newSession();
    setSessionState(s);
    started.current = true;
    lastActive.current = Date.now();
    update((st) => ensureGolden(st, today()));
    logEvent("session_started", { session_id: s.id, hero_id: state!.activeHero });
    setScreen({ name: "intro" });
  }

  if (!state) return <div className="flex h-dvh items-center justify-center text-6xl">⚡</div>;

  // ?limitSec=N shortens the soft timer for testing on the tablet.
  const testLimit = Number(new URLSearchParams(location.search).get("limitSec"));
  const limitMin = testLimit > 0 ? testLimit / 60 : state.settings.softLimitMin + (state.extendDay === today() ? state.extendMin : 0);
  // Soft timer: after the limit, announce one last mission; a mission is never stopped.
  const maybeAnnounceLast = (sayIt: boolean) => {
    const s = sessionRef.current;
    if (s.missionsAtAnnounce !== null || s.activeSec < limitMin * 60) return false;
    setSessionState((x) => ({ ...x, missionsAtAnnounce: x.missions }));
    if (sayIt) say("last_mission");
    return true;
  };
  const ctx = { state, update, go, session, setSession, today, maybeAnnounceLast };

  return (
    <GameCtx.Provider value={ctx}>
      <main className="game-root relative h-dvh w-screen overflow-hidden" data-screen={screen.name} data-reduce-motion={state.settings.reduceMotion || undefined}>
        {screen.name === "boot" && <Boot onStart={start} />}
        {screen.name === "intro" && <Intro />}
        {screen.name === "city" && <City />}
        {screen.name === "world" && <LettersWorld />}
        {screen.name === "mission" && <Mission key={`${screen.game}-${screen.item}-${session.missions}`} game={screen.game} item={screen.item} golden={screen.golden} />}
        {screen.name === "reward" && <Reward applied={screen.applied} mission={screen.mission} quiz={screen.quiz} />}
        {screen.name === "quizPick" && <QuizPick />}
        {screen.name === "quiz" && <Quiz key={`${screen.item}-${session.missions}`} item={screen.item} />}
        {screen.name === "summary" && <Summary onEnd={() => endSession(sessionRef.current.missionsAtAnnounce !== null ? "soft_limit" : "closed")} />}
        {screen.name === "bye" && <Bye />}
        {screen.name === "shop" && <Shop />}
        {screen.name === "album" && <Album />}
        {screen.name === "parent" && <Parent />}
      </main>
    </GameCtx.Provider>
  );
}
