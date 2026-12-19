// Analytics events (SPEC 7). Every property is an id, enum, number or boolean:
// no free text and never the child's name. Phase 2 keeps them in memory; the
// IndexedDB store (lib/store) persists them from phase 4.

export interface EventProps {
  session_started: { session_id: string; hero_id: string };
  session_ended: { session_id: string; duration_s: number; missions: number; reason: "soft_limit" | "idle" | "closed" };
  world_entered: { world: string };
  mission_started: { mission_id: string; world: string; game: string; item_id: string; level: number; golden: boolean };
  mission_finished: { mission_id: string; stars: number; coins: number; duration_s: number };
  mission_abandoned: { mission_id: string; items_done: number };
  item_answered: { mission_id: string; item_id: string; correct: boolean; attempt: number; ms: number };
  trace_completed: { item_id: string; stage: string; level: number; score: number; result: "ok" | "fail" | "mirrored" };
  track_completed: { track_id: string; accuracy: number; duration_ms: number };
  mastery_changed: { item_id: string; from: string; to: string };
  golden_completed: { world: string; item_id: string };
  level_up: { hero_id: string; level: number };
  item_purchased: { item_id: string; price: number; balance_after: number };
  parent_asked_to_play: Record<string, never>;
}
export type EventType = keyof EventProps;

export interface GameEvent<T extends EventType = EventType> {
  id: string;
  type: T;
  ts: number;
  props: EventProps[T];
}

export function makeEvent<T extends EventType>(
  type: T,
  props: EventProps[T],
  id: string,
  ts: number,
): GameEvent<T> {
  for (const [k, v] of Object.entries(props)) {
    const t = typeof v;
    if (t !== "string" && t !== "number" && t !== "boolean") throw new Error(`event ${type}.${k}: bad type`);
    // Ids and enums only: short, no spaces.
    if (t === "string" && ((v as string).length > 64 || /\s/.test(v as string))) {
      throw new Error(`event ${type}.${k}: free text not allowed`);
    }
  }
  return { id, type, ts, props };
}

type Sink = (e: GameEvent) => void;
const sinks = new Set<Sink>();
export const memoryLog: GameEvent[] = [];

export function newId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

export function track<T extends EventType>(type: T, props: EventProps[T]): GameEvent<T> {
  const e = makeEvent(type, props, newId(), Date.now());
  memoryLog.push(e);
  if (memoryLog.length > 500) memoryLog.shift();
  sinks.forEach((s) => s(e));
  return e;
}

export function onEvent(s: Sink): () => void {
  sinks.add(s);
  return () => sinks.delete(s);
}
