// IndexedDB on the tablet: the single source of truth (SPEC S12). No library.
// Stores: events, results, progress (keyPath id; writing the same id twice keeps one record),
// kv (the SavedState under "state").
import type { GameEvent } from "@/lib/events";
import type { ItemProgress } from "@/lib/learning";
import { migrate, type SavedState } from "./schema";

const DB_NAME = "rani-heroes";
/** Bump with a new branch in `upgrade` when stores change. Never delete a store holding progress. */
const DB_VERSION = 1;

export interface ResultRecord {
  id: string;
  ts: number;
  day: string;
  mission_id: string;
  world: string;
  game: string;
  item: string;
  skill: "recog" | "write" | "none";
  first_try: boolean;
  wrong: number;
  level: number;
  unaided: boolean;
}

export interface TraceSample {
  /** "<item>:<week>" — one sample per letter per week (S20). */
  id: string;
  item: string;
  week: string;
  ts: number;
  strokes: number[][][];
}

type StoreName = "events" | "results" | "progress" | "kv" | "samples";
const STORES: StoreName[] = ["events", "results", "progress", "kv", "samples"];

let dbp: Promise<IDBDatabase> | null = null;

function req<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((res, rej) => {
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}

function done(tx: IDBTransaction): Promise<void> {
  return new Promise((res, rej) => {
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
    tx.onabort = () => rej(tx.error ?? new Error("transaction aborted"));
  });
}

export function openDb(): Promise<IDBDatabase> {
  dbp ??= new Promise((res, rej) => {
    const r = indexedDB.open(DB_NAME, DB_VERSION);
    r.onupgradeneeded = () => {
      const db = r.result;
      // v1: initial stores
      if (!db.objectStoreNames.contains("events")) db.createObjectStore("events", { keyPath: "id" });
      if (!db.objectStoreNames.contains("results")) db.createObjectStore("results", { keyPath: "id" });
      if (!db.objectStoreNames.contains("progress")) db.createObjectStore("progress", { keyPath: "id" });
      if (!db.objectStoreNames.contains("kv")) db.createObjectStore("kv");
      if (!db.objectStoreNames.contains("samples")) db.createObjectStore("samples", { keyPath: "id" });
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}

/** Ask the browser not to evict our data (Chrome may otherwise clear it under storage pressure). */
export async function requestPersist(): Promise<boolean> {
  try {
    if (navigator.storage?.persisted && (await navigator.storage.persisted())) return true;
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}

export async function loadAll(): Promise<{ state: SavedState; progress: Record<string, ItemProgress> }> {
  const db = await openDb();
  const tx = db.transaction(["kv", "progress"], "readonly");
  const [raw, rows] = await Promise.all([
    req(tx.objectStore("kv").get("state")),
    req(tx.objectStore("progress").getAll() as IDBRequest<ItemProgress[]>),
  ]);
  return { state: migrate(raw), progress: Object.fromEntries(rows.map((p) => [p.id, p])) };
}

export async function putEvent(e: GameEvent): Promise<void> {
  const db = await openDb();
  const tx = db.transaction("events", "readwrite");
  tx.objectStore("events").put(e);
  await done(tx);
}

export interface Commit {
  state?: SavedState;
  results?: ResultRecord[];
  progress?: ItemProgress[];
  events?: GameEvent[];
  samples?: TraceSample[];
}

/** Write everything that belongs together in one transaction: all of it lands, or none. */
export async function commit(c: Commit): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORES, "readwrite");
  if (c.state) tx.objectStore("kv").put(c.state, "state");
  c.results?.forEach((r) => tx.objectStore("results").put(r));
  c.progress?.forEach((p) => tx.objectStore("progress").put(p));
  c.events?.forEach((e) => tx.objectStore("events").put(e));
  c.samples?.forEach((s) => tx.objectStore("samples").put(s));
  await done(tx);
}

/**
 * Read-modify-write of the saved state inside one transaction, so two quick taps
 * can't both spend from the same balance. `fn` returns null to change nothing, or the
 * new state plus any records that must land with it.
 */
export async function updateState(fn: (s: SavedState) => (Commit & { state: SavedState }) | null): Promise<SavedState> {
  const db = await openDb();
  const tx = db.transaction(STORES, "readwrite");
  const kv = tx.objectStore("kv");
  const cur = migrate(await req(kv.get("state")));
  const next = fn(cur);
  if (next) {
    kv.put(next.state, "state");
    next.results?.forEach((r) => tx.objectStore("results").put(r));
    next.progress?.forEach((p) => tx.objectStore("progress").put(p));
    next.events?.forEach((e) => tx.objectStore("events").put(e));
    next.samples?.forEach((x) => tx.objectStore("samples").put(x));
  }
  await done(tx);
  return next?.state ?? cur;
}

/** One writing sample per item per week (S20): a newer attempt that week replaces the older one. */
export async function putSample(sample: TraceSample): Promise<void> {
  const db = await openDb();
  const tx = db.transaction("samples", "readwrite");
  tx.objectStore("samples").put(sample);
  await done(tx);
}

export async function getAll<T>(store: Exclude<StoreName, "kv">): Promise<T[]> {
  const db = await openDb();
  return req(db.transaction(store, "readonly").objectStore(store).getAll() as IDBRequest<T[]>);
}

export interface Backup {
  app: "rani-heroes";
  version: number;
  exportedAt: number;
  state: SavedState;
  progress: ItemProgress[];
  results: ResultRecord[];
  events: GameEvent[];
  samples: TraceSample[];
}

export async function exportAll(now: number): Promise<Backup> {
  const db = await openDb();
  const tx = db.transaction(STORES, "readonly");
  const [raw, progress, results, events, samples] = await Promise.all([
    req(tx.objectStore("kv").get("state")),
    req(tx.objectStore("progress").getAll()),
    req(tx.objectStore("results").getAll()),
    req(tx.objectStore("events").getAll()),
    req(tx.objectStore("samples").getAll()),
  ]);
  return { app: "rani-heroes", version: DB_VERSION, exportedAt: now, state: migrate(raw), progress, results, events, samples };
}

/** Replace everything with a backup (the parent confirmed first). */
export function isBackup(b: unknown): b is Backup {
  const x = b as Partial<Backup> | null;
  const rows = (v: unknown) => Array.isArray(v) && v.every((r) => typeof r === "object" && r !== null && typeof (r as { id?: unknown }).id === "string");
  return (
    !!x && x.app === "rani-heroes" && typeof x.state === "object" && x.state !== null &&
    rows(x.progress) && rows(x.results) && rows(x.events) && (x.samples === undefined || rows(x.samples))
  );
}

/** Replace everything with a backup (the parent confirmed first). A bad file changes nothing. */
export async function importAll(b: unknown): Promise<void> {
  if (!isBackup(b)) throw new Error("not a valid rani-heroes backup");
  const db = await openDb();
  const tx = db.transaction(STORES, "readwrite");
  try {
    for (const s of STORES) tx.objectStore(s).clear();
    tx.objectStore("kv").put(migrate(b.state), "state");
    b.progress.forEach((p) => tx.objectStore("progress").put(p));
    b.results.forEach((r) => tx.objectStore("results").put(r));
    b.events.forEach((e) => tx.objectStore("events").put(e));
    (b.samples ?? []).forEach((s) => tx.objectStore("samples").put(s));
  } catch (err) {
    tx.abort();
    throw err;
  }
  await done(tx);
}

export async function clearAll(): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORES, "readwrite");
  for (const s of STORES) tx.objectStore(s).clear();
  await done(tx);
}
