"use client";
// After a mission: stars, ברקים, the level bar filling (SPEC S7, S17).
import { useEffect, useState } from "react";
import { say, sfx } from "@/lib/audio";
import { CONFIG } from "@/lib/config";
import { levelProgress, visualStage } from "@/lib/economy";
import type { MissionApplied, MissionResult } from "@/lib/game/state";
import { sessionOver, useGame } from "./GameContext";
import { Coins } from "./Chrome";
import { Hero } from "./Hero";
import { LevelBar } from "./LevelBar";
import { LetterGlyph } from "./LetterGlyph";

export function Reward({ applied, mission, quiz }: { applied: MissionApplied; mission: MissionResult; quiz?: { passed: boolean } }) {
  const { state, go, session, maybeAnnounceLast } = useGame();
  const { reward, levelBefore, levelAfter } = applied;
  const hero = state.activeHero;
  const starsNow = state.heroes[hero]?.stars ?? 0;
  const before = starsNow - reward.heroStars;
  const levelUp = levelAfter > levelBefore;
  const [shown, setShown] = useState(0);
  const endNow = sessionOver(session);

  useEffect(() => {
    const lines: string[] = [quiz ? (quiz.passed ? "quiz_pass" : "quiz_retry") : mission.golden ? "golden_done" : "task_done"];
    if (levelUp) lines.push("level_up");
    if (levelUp && visualStage(levelAfter, CONFIG.levels) > visualStage(levelBefore, CONFIG.levels)) lines.push("level_glow");
    else if (!levelUp && levelProgress(starsNow, CONFIG.levels) >= CONFIG.levels.nearHintAt) lines.push("level_near");
    if (maybeAnnounceLast(false)) lines.push("last_mission");
    say(lines);
    let i = 0;
    const t = setInterval(() => {
      i++;
      setShown(i);
      sfx.coin();
      if (i >= reward.stars) { clearInterval(t); if (levelUp) setTimeout(sfx.levelUp, 600); }
    }, 450);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="reward-bg relative flex h-full w-full flex-col items-center justify-center gap-6" aria-label="reward" data-stars={reward.stars} data-coins={reward.coins}>
      <div className="absolute right-4 top-4"><Coins /></div>
      <div className="flex gap-6 text-[16vh]">
        {[1, 2, 3].map((i) => <span key={i} className={i <= shown ? "star-pop" : "opacity-15 grayscale"}>⭐</span>)}
      </div>
      <div className="flex items-center gap-8">
        <Hero id={hero} worn={state.worn} stage={visualStage(levelAfter, CONFIG.levels)} size={190} pose={levelUp ? "cheer" : "run"} />
        <div className="flex flex-col items-center gap-4">
          <div className="text-6xl font-black text-yellow-300" dir="ltr">+{reward.coins} ⚡</div>
          <LevelBar stars={starsNow} animateFrom={before} width={340} />
          {levelUp && <div className="levelup text-7xl">🎉</div>}
          {quiz?.passed && <div aria-label="quiz-sticker" className="levelup relative mt-3 flex h-32 w-32 items-center justify-center rounded-full bg-gradient-to-b from-sky-300 to-indigo-600 text-white shadow-xl ring-4 ring-yellow-200"><LetterGlyph ch={mission.item} size="80px" /><span className="absolute -bottom-2 -left-2 text-5xl">🏆</span></div>}
        </div>
      </div>
      <button type="button" aria-label="next" onClick={() => go(endNow ? { name: "summary" } : quiz ? { name: "quizPick" } : { name: "world" })}
        className="pulse mt-4 flex h-28 w-28 items-center justify-center rounded-full bg-green-500 text-6xl text-white shadow-2xl ring-8 ring-white/40">{endNow ? "🏁" : "▶"}</button>
    </div>
  );
}
