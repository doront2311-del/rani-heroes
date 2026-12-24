"use client";
// Saves the game on the tablet (IndexedDB), with an export/import backup file. No server.
import { initialState, type GameEvent, type GameState } from "./game/state";

const DB = "rani-heroes";
const STORE = "kv";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function get<T>(key: string): Promise<T | undefined> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE).objectStore(STORE).get(key);
    req.onsuccess = () => resolve(req.result as T | undefined);
    req.onerror = () => reject(req.error);
  });
}

async function put(key: string, value: unknown): Promise<void> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadState(): Promise<GameState> {
  const s = await get<GameState>("state");
  if (!s) return initialState();
  const base = initialState();
  return { ...base, ...s, settings: { ...base.settings, ...s.settings } };
}

export const saveState = (s: GameState) => put("state", s);

export async function loadEvents(): Promise<GameEvent[]> {
  return (await get<GameEvent[]>("events")) ?? [];
}

let pending: GameEvent[] = [];
let chain: Promise<void> = Promise.resolve();

async function flush() {
  if (!pending.length) return;
  const batch = pending;
  pending = [];
  const all = await loadEvents();
  const ids = new Set(all.map((e) => e.id));
  await put("events", [...all, ...batch.filter((e) => !ids.has(e.id))].slice(-20000));
}

/** Events go to a local log; each has a unique id. No child name, no free text. */
export function logEvent(name: string, props: GameEvent["props"] = {}) {
  pending.push({ id: crypto.randomUUID(), at: new Date().toISOString(), name, props });
  chain = chain.then(flush).catch(() => {});
}

export async function exportBackup(): Promise<string> {
  return JSON.stringify({ app: "rani-heroes", at: new Date().toISOString(), state: await get("state"), events: await loadEvents() });
}

export async function importBackup(text: string): Promise<GameState> {
  const data = JSON.parse(text);
  if (data.app !== "rani-heroes" || !data.state) throw new Error("not a backup file");
  await put("state", data.state);
  await put("events", data.events ?? []);
  return loadState();
}

export async function deleteAll() {
  await put("state", undefined);
  await put("events", []);
}
