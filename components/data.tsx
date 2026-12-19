"use client";
// Game data from the tablet's IndexedDB (SPEC S12), loaded once and kept in memory.
// Every change goes through lib/store in one transaction, then updates memory.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { getVoice } from "@/lib/audio";
import { setSfxMuted } from "@/lib/audio/sfx";
import { newId, onEvent, track } from "@/lib/events";
import type { ItemProgress } from "@/lib/learning";
import { applyMission, type FinishedMission } from "@/lib/store/apply";
import { loadAll, putEvent, requestPersist, updateState, type Commit } from "@/lib/store/db";
import { defaultState, type SavedState } from "@/lib/store/schema";
import { SettingsContext } from "./settings";

export interface GameData {
  ready: boolean;
  /** False if IndexedDB failed: the game still plays, nothing is saved. */
  saving: boolean;
  state: SavedState;
  progress: Record<string, ItemProgress>;
  finishMission: (m: FinishedMission) => Promise<void>;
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

  const change = useCallback<GameData["change"]>(async (fn) => {
    try {
      const next = await updateState(fn);
      stateRef.current = next;
      setState(next);
      return next;
    } catch {
      // Not saved (storage unavailable): apply once in memory so play goes on.
      const next = fn(stateRef.current)?.state ?? stateRef.current;
      stateRef.current = next;
      setState(next);
      setSaving(false);
      return next;
    }
  }, []);

  const finishMission = useCallback(
    async (m: FinishedMission) => {
      let changes: ReturnType<typeof applyMission>["changes"] = [];
      let touched: ItemProgress[] = [];
      await change((s) => {
        const out = applyMission(s, progressRef.current, m, newId);
        if (!out.credited) return null;
        changes = out.changes;
        touched = out.progress;
        return { state: out.state, results: out.results, progress: out.progress };
      });
      if (touched.length) setProgress((p) => ({ ...p, ...Object.fromEntries(touched.map((t) => [t.id, t])) }));
      for (const c of changes) track("mastery_changed", { item_id: c.id, from: c.from, to: c.to });
    },
    [change],
  );

  const value = useMemo<GameData>(
    () => ({ ready, saving, state, progress, finishMission, change, reload }),
    [ready, saving, state, progress, finishMission, change, reload],
  );

  return (
    <Ctx.Provider value={value}>
      <SettingsContext.Provider value={state.settings}>{children}</SettingsContext.Provider>
    </Ctx.Provider>
  );
}
