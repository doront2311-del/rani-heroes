"use client";
import { LetterGlyph } from "@/components/LetterGlyph";
// End of session: what he did, the finish bonus into the level bar, then shop or goodbye (SPEC S16).
import { useEffect, useRef, useState } from "react";
import { say, sfx } from "@/lib/audio";
import { CONFIG } from "@/lib/config";
import { lk } from "@/lib/content/letters";
import { visualStage } from "@/lib/economy";
import { applySessionBonus, heroLevel } from "@/lib/game/state";
import { logEvent } from "@/lib/storage";
import { useGame } from "./GameContext";
import { Hero } from "./Hero";
import { LevelBar } from "./LevelBar";

export function Summary({ onEnd }: { onEnd: () => void }) {
  const { state, update, go, session } = useGame();
  const done = useRef(false);
  const [before] = useState(state.heroes[state.activeHero]?.stars ?? 0);
  const letters = [...new Set(session.practiced)];

  useEffect(() => {
    if (done.current) return;
    done.current = true;
    const r = applySessionBonus(state);
    update(() => r.state);
    if (r.levelAfter > r.levelBefore) logEvent("level_up", { hero_id: state.activeHero, level: r.levelAfter });
    onEnd();
    sfx.success();
    say([
      ...(letters.length ? ["today_learned", ...letters.map((ch) => `${lk(ch)}_say`)] : []),
      "session_bonus",
      ...(r.levelAfter > r.levelBefore ? ["level_up"] : []),
      "shop_or_bye",
    ]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stars = state.heroes[state.activeHero]?.stars ?? 0;
  return (
    <div className="reward-bg flex h-full w-full flex-col items-center justify-center gap-6" aria-label="summary">
      <div className="flex items-center gap-10">
        <Hero id={state.activeHero} worn={state.worn} stage={visualStage(heroLevel(state, state.activeHero), CONFIG.levels)} size={200} pose="run" />
        <div className="flex flex-col items-center gap-4">
          <div className="flex flex-wrap justify-center gap-3">
            {letters.map((ch) => <span key={ch} className="flex h-24 w-24 items-center justify-center rounded-2xl bg-white text-indigo-900 shadow-lg"><LetterGlyph ch={ch} size={72} /></span>)}
          </div>
          <div className="text-6xl font-black text-yellow-300" dir="ltr">+{session.coins} ⚡</div>
          <div className="flex gap-2 text-5xl">{Array.from({ length: Math.min(session.missions, 12) }, (_, i) => <span key={i}>⭐</span>)}</div>
          <LevelBar stars={stars} animateFrom={before} width={360} />
        </div>
      </div>
      <div className="flex gap-16">
        <button type="button" aria-label="to-shop" onClick={() => go({ name: "shop" })} className="flex h-32 w-32 items-center justify-center rounded-full bg-amber-400 text-7xl shadow-2xl ring-8 ring-white/40">🛒</button>
        <button type="button" aria-label="bye" onClick={() => go({ name: "bye" })} className="flex h-32 w-32 items-center justify-center rounded-full bg-sky-400 text-7xl shadow-2xl ring-8 ring-white/40">👋</button>
      </div>
    </div>
  );
}
