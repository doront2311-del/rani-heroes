"use client";
// Game data from the tablet's IndexedDB (SPEC S12), loaded once and kept in memory.
// Every change goes through lib/store in one transaction, then updates memory.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { getVoice } from "@/lib/audio";
import { setSfxMuted } from "@/lib/audio/sfx";
import { newId, onEvent, track } from "@/lib/events";
import type { ItemProgress } from "@/lib/learning";
import { buy, levelFromStars, selectHero as pickHero, toggleGear as wearGear, type BuyCheck } from "@/lib/economy";
import { goldenForDay } from "@/lib/session";
import { applyMission, applySessionEnd, type FinishedMission } from "@/lib/store/apply";
import { loadAll, putEvent, requestPersist, updateState, type Commit } from "@/lib/store/db";
import { defaultState, type SavedState } from "@/lib/store/schema";
import { setCustomWords } from "./games/words";
import { SettingsContext } from "./settings";

export interface GameData {
  ready: boolean;
  /** False if IndexedDB failed: the game still plays, nothing is saved. */
  saving: boolean;
  state: SavedState;
  progress: Record<string, ItemProgress>;
  /** Saves a finished mission; returns the new level if the active hero levelled up. */
  finishMission: (m: FinishedMission) => Promise<{ levelUp?: number; newStickers: string[] }>;
  /** Session-end bonus; returns the new level if it caused a level up. */
  endSession: (sessionId: string) => Promise<{ bonus: number; levelUp?: number }>;
  /** Make sure today's golden missions are picked. */
  ensureGolden: (today: string, pick: (world: string) => string, worlds: readonly string[]) => Promise<void>;
  buyItem: (itemId: string) => Promise<BuyCheck>;
  toggleGear: (itemId: string) => Promise<void>;
  selectHero: (heroId: string) => Promise<void>;
  knownLetters: number;
  /** Transactional change of the saved state (returns null to change nothing). */
  change: (fn: (s: SavedState) => (Commit & { state: SavedState }) | null) => Promise<SavedState>;
  reload: () => Promise<void>;
}

const Ctx = createContext<GameData | null>(null);

export function useGameData(): GameData {
  const d = useContext(Ctx);
  if (!d) throw new Error("useGameData outside GameDataProvider");
  return d;
}

export function GameDataProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SavedState>(defaultState);
  const [progress, setProgress] = useState<Record<string, ItemProgress>>({});
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(true);
  const progressRef = useRef(progress);
  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);

  const reload = useCallback(async () => {
    try {
      const all = await loadAll();
      setState(all.state);
      setProgress(all.progress);
    } catch {
      setSaving(false);
    }
    setReady(true);
  }, []);

  useEffect(() => {
    loadAll()
      .then((all) => {
        setState(all.state);
        setProgress(all.progress);
      })
      .catch(() => setSaving(false))
      .finally(() => setReady(true));
    void requestPersist();
    // Every analytics event is saved with its unique id (same id twice = one record).
    return onEvent((e) => {
      putEvent(e).catch(() => undefined);
    });
  }, []);

  useEffect(() => {
    getVoice().setMuted(state.settings.muted);
    setSfxMuted(state.settings.muted);
  }, [state.settings.muted]);

  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => setCustomWords(state.customWords), [state.customWords]);

  /** Once a save fails, the rest of this visit plays from memory only (never mixing in stale saved data). */
  const memoryOnly = useRef(false);
  const change = useCallback<GameData["change"]>(async (fn) => {
    const inMemory = () => {
      const next = fn(stateRef.current)?.state ?? stateRef.current;
      stateRef.current = next;
      setState(next);
      return next;
    };
    if (memoryOnly.current) return inMemory();
    let fnError: unknown = null;
    try {
      const next = await updateState((s) => {
        try {
          return fn(s);
        } catch (e) {
          fnError = e;
          throw e;
        }
      });
      stateRef.current = next;
      setState(next);
      return next;
    } catch (err) {
      // A bug inside fn is not a storage problem: don't run it again.
      if (fnError) throw err;
      memoryOnly.current = true;
      setSaving(false);
      return inMemory();
    }
  }, []);

  const knownLetters = useMemo(
    () => Object.values(progress).filter((p) => p.kind === "letter" && p.state === "known").length,
    [progress],
  );
  const knownRef = useRef(knownLetters);
  useEffect(() => {
    knownRef.current = knownLetters;
  }, [knownLetters]);

  const finishMission = useCallback(
    async (m: FinishedMission) => {
      let changes: ReturnType<typeof applyMission>["changes"] = [];
      let touched: ItemProgress[] = [];
      let levelUp: number | undefined;
      let hero = "";
      let newStickers: string[] = [];
      let goldenDone = false;
      await change((s) => {
        const out = applyMission(s, progressRef.current, m, newId);
        if (!out.credited) return null;
        newStickers = out.newStickers;
        goldenDone = out.goldenDone;
        changes = out.changes;
        touched = out.progress;
        hero = s.activeHero;
        const before = levelFromStars(s.heroes[hero]?.stars ?? 0);
        const after = levelFromStars(out.state.heroes[hero]?.stars ?? 0);
        levelUp = after > before ? after : undefined;
        return { state: out.state, results: out.results, progress: out.progress };
      });
      if (touched.length) setProgress((p) => ({ ...p, ...Object.fromEntries(touched.map((t) => [t.id, t])) }));
      for (const c of changes) track("mastery_changed", { item_id: c.id, from: c.from, to: c.to });
      if (levelUp) track("level_up", { hero_id: hero, level: levelUp });
      if (goldenDone) track("golden_completed", { world: m.world, item_id: m.todayItem });
      return { levelUp, newStickers };
    },
    [change],
  );

  const endSession = useCallback(
    async (sessionId: string) => {
      let bonus = 0;
      let levelUp: number | undefined;
      let hero = "";
      await change((s) => {
        const out = applySessionEnd(s, sessionId);
        if (!out.bonus) return null;
        bonus = out.bonus;
        hero = s.activeHero;
        const before = levelFromStars(s.heroes[hero]?.stars ?? 0);
        const after = levelFromStars(out.state.heroes[hero]?.stars ?? 0);
        levelUp = after > before ? after : undefined;
        return { state: out.state };
      });
      if (levelUp) track("level_up", { hero_id: hero, level: levelUp });
      return { bonus, levelUp };
    },
    [change],
  );

  const ensureGolden = useCallback(
    async (today: string, pick: (world: string) => string, worlds: readonly string[]) => {
      await change((s) => {
        const g = goldenForDay(s.golden, today, pick, worlds);
        return JSON.stringify(g) === JSON.stringify(s.golden) ? null : { state: { ...s, golden: g } };
      });
    },
    [change],
  );

  // Spending happens only here: the check and the write share one IndexedDB transaction,
  // so a double tap can't buy twice or take the balance below zero.
  const buyItem = useCallback(
    async (itemId: string) => {
      let result = "unknown" as BuyCheck;
      let price = 0;
      const next = await change((s) => {
        const before = s.coins;
        const out = buy(s, itemId, knownRef.current);
        result = out.result;
        if (out.result !== "ok") return null;
        price = before - out.wallet.coins;
        return { state: out.wallet };
      });
      if (result === "ok") track("item_purchased", { item_id: itemId, price, balance_after: next.coins });
      return result;
    },
    [change],
  );

  const toggleGear = useCallback(
    async (itemId: string) => {
      await change((s) => {
        const next = wearGear(s, s.activeHero, itemId);
        return next === s ? null : { state: next };
      });
    },
    [change],
  );

  const selectHero = useCallback(
    async (heroId: string) => {
      await change((s) => {
        const next = pickHero(s, heroId);
        return next === s ? null : { state: next };
      });
    },
    [change],
  );

  const value = useMemo<GameData>(
    () => ({ ready, saving, state, progress, finishMission, endSession, ensureGolden, buyItem, toggleGear, selectHero, knownLetters, change, reload }),
    [ready, saving, state, progress, finishMission, endSession, ensureGolden, buyItem, toggleGear, selectHero, knownLetters, change, reload],
  );

  return (
    <Ctx.Provider value={value}>
      <SettingsContext.Provider value={state.settings}>{children}</SettingsContext.Provider>
    </Ctx.Provider>
  );
}
