"use client";
// Shared mission frame (SPEC 3.5): instruction → 4–6 items → wrong 1 try again / 2 hint /
// 3 together → reward. No X, no sad sound, nothing is taken away on a mistake.
import { useEffect, useMemo, useRef, useState } from "react";
import { GAME } from "@/config/game";
import { V } from "@/config/voice";
import { getVoice } from "@/lib/audio";
import { now } from "@/lib/time";
import { playSfx } from "@/lib/audio/sfx";
import { coinsFor } from "@/lib/economy";
import { newId, track } from "@/lib/events";
import { accuracy, assistFor, missionLength, starsFor, type ItemOutcome } from "@/lib/mission";
import type { AnyGame } from "../games";
import ActiveHero from "../ActiveHero";
import type { HeroMood } from "../Hero";
import LevelBar from "../ui/LevelBar";
import HomeButton from "../ui/HomeButton";

export interface MissionResult {
  missionId: string;
  accuracy: number;
  stars: 1 | 2 | 3;
  coins: number;
  outcomes: ItemOutcome[];
}

export default function MissionFrame({
  game,
  todayItem,
  level,
  golden,
  heroId,
  rand,
  onFinish,
  onContinue,
  onAbandon,
}: {
  game: AnyGame;
  todayItem: string;
  level: number;
  golden: boolean;
  heroId: string;
  rand: () => number;
  /** Called once when the last item is done: the mission is credited right away, whatever is tapped next. */
  onFinish: (r: MissionResult) => void;
  /** The green button on the reward screen. */
  onContinue: () => void;
  onAbandon: () => void;
}) {
  const missionId = useMemo(() => newId(), []);
  const items = useMemo(() => game.build(todayItem, level, game.length?.(level) ?? missionLength(rand()), rand), [game, todayItem, level, rand]);
  const [index, setIndex] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [locked, setLocked] = useState(false);
  const [mood, setMood] = useState<HeroMood>("idle");
  const [moodKey, setMoodKey] = useState(0);
  const [result, setResult] = useState<MissionResult | null>(null);
  const outcomes = useRef<ItemOutcome[]>([]);
  const startedAt = useRef(0);
  const itemStart = useRef(0);
  const praiseTurn = useRef(Math.floor(rand() * 6));
  // Synchronous guards: state updates land a render later, so double taps need refs.
  const busy = useRef(false);
  const continued = useRef(false);
  const alive = useRef(true);
  const paid = useRef(false);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const item = items[index];

  useEffect(() => {
    startedAt.current = now();
    track("mission_started", { mission_id: missionId, world: game.world, game: game.id, item_id: todayItem, level, golden });
    if (golden) getVoice().say("golden");
  }, [missionId, game, todayItem, level, golden]);

  useEffect(() => {
    if (!item) return;
    itemStart.current = now();
    getVoice().say(game.instruction(item), { interrupt: index > 0 || !golden });
  }, [item, index, game, golden]);

  const cheer = (m: HeroMood) => {
    setMood(m);
    setMoodKey((k) => k + 1);
  };

  const answer = (correct: boolean, note?: string, score?: number) => {
    if (busy.current || locked || result) return;
    const attempt = wrong + 1;
    track("item_answered", {
      mission_id: missionId,
      item_id: game.itemId(item),
      correct,
      attempt,
      ms: now() - itemStart.current,
    });
    if (!correct) {
      const next = assistFor(attempt);
      setWrong(attempt);
      cheer("hint");
      const v = getVoice();
      if (next === "retry") v.say(["try_again", ...game.instruction(item)]);
      else if (next === "hint") v.say("hint");
      else v.say("together");
      return;
    }
    busy.current = true;
    const sk = game.skill?.(item, level) ?? { skill: "recog" as const };
    outcomes.current.push({ firstTry: wrong === 0, wrong, item: game.itemId(item), skill: sk.skill, unaided: !!sk.unaided, score });
    setLocked(true);
    cheer("cheer");
    playSfx("correct");
    // Praise only every GAME.mission.praiseEvery items so it doesn't repeat each time; the teaching line always plays.
    const lines: string[] = note ? [note] : [];
    const teach = game.correctVoice?.(item);
    if (teach) lines.push(teach);
    praiseTurn.current += 1;
    if (praiseTurn.current % GAME.mission.praiseEvery === 0) lines.push(V.praise(Math.floor(praiseTurn.current / GAME.mission.praiseEvery)));
    const said = lines.length ? getVoice().say(lines) : Promise.resolve();
    const minWait = new Promise((r) => setTimeout(r, GAME.mission.nextItemDelayMs));
    void Promise.all([said, minWait]).then(() => {
      if (!alive.current) return;
      if (index + 1 < items.length) {
        busy.current = false;
        setIndex(index + 1);
        setWrong(0);
        setLocked(false);
        setMood("idle");
      } else finish();
    });
  };

  const finish = () => {
    const acc = accuracy(outcomes.current);
    const stars = starsFor(acc, game.starThresholds);
    const coins = coinsFor(stars, golden);
    const r: MissionResult = { missionId, accuracy: acc, stars, coins, outcomes: outcomes.current };
    track("mission_finished", {
      mission_id: missionId,
      stars,
      coins,
      duration_s: Math.round((now() - startedAt.current) / 1000),
    });
    setResult(r);
    if (!paid.current) {
      paid.current = true;
      onFinish(r);
    }
    cheer("run");
    playSfx("win");
    getVoice().say(stars === 3 ? "task_done_star" : "task_done");
  };

  const abandon = () => {
    alive.current = false;
    if (!result) track("mission_abandoned", { mission_id: missionId, items_done: outcomes.current.length });
    onAbandon();
  };

  return (
    <div className="relative flex h-full w-full" data-testid="mission" data-game={game.id}>
      <HomeButton onHome={abandon} longPress={!result} />
      {/* progress: one dot per item */}
      <div className="absolute top-6 left-1/2 flex -translate-x-1/2 gap-3" data-testid="progress">
        {items.map((_, i) => (
          <span
            key={i}
            className={`h-6 w-6 rounded-full transition-colors duration-300 ${
              i < index || result ? "bg-yellow-300" : i === index ? "bg-sky-300" : "bg-slate-600"
            }`}
          />
        ))}
      </div>
      {golden && <span className="absolute top-4 right-6 text-5xl">🌟</span>}
      <div className="flex flex-1 items-center justify-center">
        {!result && item && <game.View key={index} item={item} assist={assistFor(wrong)} locked={locked} heroId={heroId} onAnswer={answer} />}
        {result && (
          <div className="anim-pop flex flex-col items-center gap-8" data-testid="reward">
            <div className="flex gap-4 text-8xl">
              {[1, 2, 3].map((s) => (
                <span key={s} className={s <= result.stars ? "" : "opacity-20 grayscale"}>⭐</span>
              ))}
            </div>
            <div className="flex items-center gap-3 text-7xl" data-testid="coins" data-coins={result.coins}>
              {Array.from({ length: result.coins }, (_, i) => (
                <span key={i} className="anim-pop" style={{ animationDelay: `${300 + i * 150}ms` }}>⚡</span>
              ))}
            </div>
            <button
              type="button"
              data-testid="continue"
              className="mt-4 flex h-28 w-28 items-center justify-center rounded-full bg-emerald-500 text-7xl"
              onClick={() => {
                if (continued.current) return;
                continued.current = true;
                playSfx("coin");
                onContinue();
              }}
            >
              ⬅️
            </button>
          </div>
        )}
      </div>
      <div className="flex w-56 flex-col items-center justify-end gap-3 pb-6">
        <ActiveHero mood={mood} moodKey={moodKey} size={150} />
        <LevelBar width={120} />
      </div>
    </div>
  );
}
