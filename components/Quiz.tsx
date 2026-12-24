"use client";
// Level quiz (SPEC S21): pick a practiced letter, then 8 short stages, each a different game.
import { useEffect, useMemo, useRef, useState } from "react";
import { say, sfx } from "@/lib/audio";
import { CONFIG } from "@/lib/config";
import { LETTER_BY_CH, lk } from "@/lib/content/letters";
import { visualStage } from "@/lib/economy";
import { connectPictures, distractorLetters } from "@/lib/game/pick";
import { applyQuiz, QUIZ_STAGES, quizLetters, quizMission, stagePassed, type QuizStage } from "@/lib/game/quiz";
import { heroLevel } from "@/lib/game/state";
import { logEvent } from "@/lib/storage";
import { useGame } from "./GameContext";
import { BackButton, Coins } from "./Chrome";
import { Hero } from "./Hero";
import { LetterGlyph } from "./LetterGlyph";
import { LevelBar } from "./LevelBar";
import { TapTarget } from "./TapTarget";
import type { GameProps } from "./Mission";
import { CatchGame } from "./games/CatchGame";
import { PictureGame } from "./games/PictureGame";
import { WriteGame } from "./games/WriteGame";
import { likeKey, mistake, praise, shuffle, wordKey } from "./games/ladder";

/** Choose the letter for the quiz. ✓ = passed before; 🔒 = not practiced yet. */
export function QuizPick() {
  const { state, go } = useGame();
  const open = quizLetters(state);
  useEffect(() => { say("quiz_pick"); }, []);
  return (
    <div className="world-bg relative flex h-full w-full flex-col items-center justify-center gap-6 p-8" aria-label="quiz-pick">
      <div className="absolute left-4 top-4"><BackButton to={{ name: "world" }} /></div>
      <div className="absolute right-4 top-4"><Coins /></div>
      <div className="text-[10vh]">🏆</div>
      <div className="grid grid-cols-11 gap-3" dir="rtl">
        {CONFIG.letters.order.map((ch) => {
          const k = lk(ch);
          const passed = state.quizPassed.includes(ch);
          const cell = "relative flex h-[7.4vw] w-[7.4vw] items-center justify-center rounded-2xl shadow-lg";
          if (!open.includes(ch))
            return (
              <button key={ch} type="button" aria-label={`quiz-letter-${ch}`} data-locked onClick={() => { sfx.soft(); say([`${k}_say`, "quiz_locked"]); }}
                className={`${cell} bg-slate-600/60 text-slate-400/70`}>
                <LetterGlyph ch={ch} size="4.4vw" />
                <span className="absolute -bottom-2 -left-2 text-[2.2vw]">🔒</span>
              </button>
            );
          return (
            <TapTarget key={ch} label={`quiz-letter-${ch}`} voice={[`${k}_say`, passed ? "quiz_done" : "quiz_letter"]}
              onEnter={() => go({ name: "quiz", item: ch })} className={`${cell} bg-white text-indigo-900 ${passed ? "ring-4 ring-green-400" : ""}`}>
              <LetterGlyph ch={ch} size="4.4vw" />
              {passed && <span data-passed className="absolute -bottom-2 -left-2 flex h-[3vw] w-[3vw] items-center justify-center rounded-full bg-green-500 text-[2vw] font-black text-white shadow">✓</span>}
            </TapTarget>
          );
        })}
      </div>
    </div>
  );
}

const STAGE_ICON: Record<QuizStage, string> = {
  name: "👂", sound: "🔤", picToLetter: "🖼️", letterToPic: "🔎", bubbles: "🫧", findAll: "👆", connect: "〰️", write: "✏️",
};

export function Quiz({ item }: { item: string }) {
  const { state, update, go, setSession, today } = useGame();
  const [stageIdx, setStageIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [results, setResults] = useState<boolean[]>([]);
  const [quizId] = useState(() => crypto.randomUUID());
  const mistakes = useRef(0);
  const finished = useRef(false);
  const [mood, setMood] = useState<"stand" | "cheer">("stand");
  const stage = QUIZ_STAGES[stageIdx];
  const k = lk(item);

  useEffect(() => {
    logEvent("quiz_started", { quiz_id: quizId, item_id: item });
    return () => { if (!finished.current) logEvent("quiz_abandoned", { quiz_id: quizId, stages_done: results.length }); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Each stage opens with a card: its number, its icon and what to do. ▶ starts it.
  useEffect(() => {
    if (playing) return;
    say([...(stageIdx === 0 ? ["quiz_start", `${k}_say`] : []), stage === "connect" ? "quiz_stage_connect" : `quiz_stage_${stageIdx + 1}`]);
  }, [stageIdx, playing, k, stage]);

  function stageDone() {
    const ok = stagePassed(stage, mistakes.current);
    logEvent("quiz_stage_finished", { quiz_id: quizId, stage, mistakes: mistakes.current, passed: ok });
    const all = [...results, ok];
    setResults(all);
    mistakes.current = 0;
    if (all.length < QUIZ_STAGES.length) {
      setTimeout(() => { setPlaying(false); setStageIdx(all.length); }, 900);
      return;
    }
    finished.current = true;
    const applied = applyQuiz(state, item, all, today());
    update(() => applied.state);
    logEvent("quiz_finished", { quiz_id: quizId, item_id: item, correct: applied.quiz.correct, passed: applied.quiz.passed });
    for (const c of applied.masteryChanges) logEvent("mastery_changed", { item_id: c.item, from: c.from, to: c.to });
    if (applied.levelAfter > applied.levelBefore) logEvent("level_up", { hero_id: state.activeHero, level: applied.levelAfter });
    setSession((s) => ({ ...s, missions: s.missions + 1, coins: s.coins + applied.reward.coins, practiced: [...s.practiced, item] }));
    setTimeout(() => go({ name: "reward", applied, mission: quizMission(item, all), quiz: { passed: applied.quiz.passed } }), 900);
  }

  const props: GameProps = {
    item,
    level: 1,
    cheer: () => { setMood("cheer"); setTimeout(() => setMood("stand"), 1200); },
    setProgress: () => {},
    onAnswer: (itemId, correct, attempt) => {
      if (!correct) mistakes.current++;
      logEvent("item_answered", { mission_id: quizId, item_id: itemId, correct, attempt, ms: 0 });
    },
    onDone: () => stageDone(),
  };
  const lv = (g: "catch" | "write") => state.difficulty[g]?.level ?? 1;
  const stars = state.heroes[state.activeHero]?.stars ?? 0;

  return (
    <div className="mission-bg relative flex h-full w-full" aria-label="quiz" data-stage={stage}>
      <div className="absolute left-4 top-4 z-20"><BackButton to={{ name: "quizPick" }} /></div>
      <div className="absolute inset-x-0 top-4 z-10 flex justify-center gap-3" aria-label="quiz-progress">
        {QUIZ_STAGES.map((s, i) => (
          <span key={s} className={`flex h-9 w-9 items-center justify-center rounded-full text-xl ${i < results.length ? (results[i] ? "bg-yellow-300" : "bg-white/60") : i === stageIdx ? "bg-white/40 ring-4 ring-yellow-300" : "bg-white/20"}`}>
            {i < results.length && results[i] ? "⭐" : ""}
          </span>
        ))}
      </div>
      <div className="flex-1 pt-12">
        {!playing && (
          <div className="flex h-full flex-col items-center justify-center gap-6" aria-label="stage-card">
            <div className="flex items-center gap-6">
              <div className="flex h-[30vh] w-[30vh] items-center justify-center rounded-[2rem] bg-white text-indigo-900 shadow-2xl"><LetterGlyph ch={item} size="24vh" /></div>
              <div className="text-[22vh] leading-none">{STAGE_ICON[stage]}</div>
            </div>
            <button type="button" aria-label="start-stage" onClick={() => { sfx.tap(); setPlaying(true); }}
              className="pulse flex h-28 w-28 items-center justify-center rounded-full bg-green-500 text-6xl text-white shadow-2xl ring-8 ring-white/40">▶</button>
          </div>
        )}
        {playing && (
          <div key={stageIdx} className="h-full">
            {stage === "name" && <ChooseLetter {...props} mode="name" />}
            {stage === "sound" && <ChooseLetter {...props} mode="sound" />}
            {stage === "picToLetter" && <ChooseLetter {...props} mode="picture" />}
            {stage === "letterToPic" && <PictureGame {...props} level={2} rounds={CONFIG.quiz.pictureRounds} />}
            {stage === "bubbles" && <CatchGame {...props} level={lv("catch") as 1 | 2 | 3} rounds={CONFIG.quiz.bubbleRounds} />}
            {stage === "findAll" && <FindAll {...props} />}
            {stage === "connect" && <Connect {...props} />}
            {stage === "write" && <WriteGame {...props} level={lv("write") as 1 | 2 | 3} rounds={1} blank />}
          </div>
        )}
      </div>
      <aside className="flex w-[17vw] flex-col items-center justify-end gap-3 pb-6">
        <Hero id={state.activeHero} worn={state.worn} stage={visualStage(heroLevel(state, state.activeHero), CONFIG.levels)} size={150} pose={mood} />
        <LevelBar stars={stars} width={170} />
      </aside>
    </div>
  );
}

type Mode = "name" | "sound" | "picture";

/** Hear the name / hear the sound / see a picture → tap the letter, a few rounds. */
function ChooseLetter({ item, mode, onAnswer, onDone, cheer }: GameProps & { mode: Mode }) {
  const letter = LETTER_BY_CH[item];
  const k = lk(item);
  const total = CONFIG.quiz.choiceRounds;
  const [n, setN] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [right, setRight] = useState(false);
  const words = useMemo(() => shuffle(letter.words.map((_, i) => i)), [letter]);
  const wi = words[n % words.length];
  const choices = useMemo(() => shuffle([item, ...distractorLetters(item, CONFIG.quiz.choices - 1)]), [item, n]); // eslint-disable-line react-hooks/exhaustive-deps
  const prompt = mode === "name" ? [`${k}_find`] : mode === "sound" ? [`${k}_sound_q`] : [wordKey(k, wi), "pic_letter_q"];

  useEffect(() => { say(prompt); }, [n]); // eslint-disable-line react-hooks/exhaustive-deps

  function tap(ch: string) {
    if (right) return;
    const a = attempt + 1;
    onAnswer(item, ch === item, a);
    if (ch === item) {
      setRight(true);
      cheer();
      sfx.coin();
      praise([`${k}_say`]);
      setTimeout(() => {
        setRight(false);
        setAttempt(0);
        if (n + 1 >= total) onDone({ accuracy: 1, outcomes: [] });
        else setN(n + 1);
      }, 1500);
      return;
    }
    setAttempt(a);
    // Name the letter he chose, then the gentle help and the question again.
    sfx.soft();
    say([`${lk(ch)}_say`, a <= 1 ? "try_again" : a === 2 ? "hint" : "together", ...prompt]);
  }

  return (
    <div className="flex h-full flex-col items-center justify-center gap-[5vh]" data-mode={mode} data-round={n}>
      <div className="flex items-center gap-4">
        {mode === "picture" && (
          <button type="button" aria-label="quiz-picture" onClick={() => say(prompt)}
            className="flex h-[28vh] w-[28vh] items-center justify-center rounded-3xl bg-white/90 text-[19vh] shadow-xl active:scale-95">{letter.words[wi].pic}</button>
        )}
        <button type="button" aria-label="replay" onClick={() => say(prompt)}
          className="flex h-20 w-20 items-center justify-center rounded-full bg-white/25 text-4xl ring-4 ring-white/50 active:scale-95">🔊</button>
      </div>
      <div className="flex gap-[3vw]">
        {choices.map((ch) => {
          const hint = attempt >= 2 && ch === item;
          const faded = attempt >= 3 && ch !== item;
          return (
            <button key={`${n}-${ch}`} type="button" aria-label={`choice-${ch}`} onClick={() => tap(ch)}
              className={`flex h-[26vh] w-[26vh] items-center justify-center rounded-3xl bg-white text-indigo-900 shadow-xl transition ${right && ch === item ? "scale-110 ring-[10px] ring-green-400" : ""} ${hint ? "golden-glow" : ""} ${faded ? "opacity-30" : ""}`}>
              <LetterGlyph ch={ch} size="18vh" />
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** A board of mixed letters: tap every copy of the letter. */
function FindAll({ item, onAnswer, onDone, cheer }: GameProps) {
  const k = lk(item);
  const cells = useMemo(() => {
    const others = distractorLetters(item, 3);
    const fill = Array.from({ length: CONFIG.quiz.findAllCells - CONFIG.quiz.findAllTargets }, (_, i) => others[i % others.length]);
    return shuffle([...Array(CONFIG.quiz.findAllTargets).fill(item), ...fill]) as string[];
  }, [item]);
  const [found, setFound] = useState<number[]>([]);
  const [wrong, setWrong] = useState<number | null>(null);
  const [misses, setMisses] = useState(0);
  const prompt = ["find_all", `${k}_say`];
  useEffect(() => { say(prompt); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function tap(i: number) {
    if (found.includes(i)) return;
    const ok = cells[i] === item;
    onAnswer(item, ok, found.length + misses + 1);
    if (ok) {
      const f = [...found, i];
      setFound(f);
      sfx.coin();
      if (f.length >= CONFIG.quiz.findAllTargets) {
        cheer();
        praise([`${k}_say`]);
        setTimeout(() => onDone({ accuracy: 1, outcomes: [] }), 1500);
      } else say(`${k}_say`);
      return;
    }
    const m = misses + 1;
    setMisses(m);
    setWrong(i);
    setTimeout(() => setWrong(null), 500);
    mistake(m, [`${lk(cells[i])}_say`, ...prompt]);
  }

  return (
    <div className="flex h-full items-center justify-center gap-6" aria-label="find-all">
      <button type="button" aria-label="replay" onClick={() => say(prompt)}
        className="flex h-20 w-20 items-center justify-center rounded-full bg-white/25 text-4xl ring-4 ring-white/50 active:scale-95">🔊</button>
      <div className="grid grid-cols-4 gap-4">
        {cells.map((ch, i) => {
          const hint = misses >= 2 && ch === item && !found.includes(i);
          return (
            <button key={i} type="button" aria-label={`cell-${ch}`} data-found={found.includes(i) || undefined} onClick={() => tap(i)}
              className={`flex h-[20vh] w-[20vh] items-center justify-center rounded-2xl shadow-xl transition ${found.includes(i) ? "bg-green-400 text-white ring-4 ring-white" : "bg-white text-indigo-900"} ${wrong === i ? "wiggle" : ""} ${hint ? "golden-glow" : ""}`}>
              <LetterGlyph ch={ch} size="13vh" color={found.includes(i) ? "#fff" : undefined} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

type XY = [number, number];

/** The letter in the middle, pictures below: draw a line from the letter to every picture that starts with it. */
function Connect({ item, onAnswer, onDone, cheer }: GameProps) {
  const k = lk(item);
  const pics = useMemo(() => connectPictures(item, (ch) => LETTER_BY_CH[ch].words.length, CONFIG.quiz.connectPictures, CONFIG.quiz.connectTargets), [item]);
  const targets = pics.filter((p) => p.ch === item).length;
  const box = useRef<HTMLDivElement>(null);
  const [linked, setLinked] = useState<{ i: number; a: XY; b: XY }[]>([]);
  const [drag, setDrag] = useState<{ start: string; a: XY; b: XY; moved: boolean } | null>(null);
  const [misses, setMisses] = useState(0);
  const [wrong, setWrong] = useState<number | null>(null);
  const done = useRef(false);
  const prompt = ["connect_go", `${k}_say`];
  useEffect(() => { say(prompt); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const local = (x: number, y: number): XY => {
    const r = box.current!.getBoundingClientRect();
    return [x - r.left, y - r.top];
  };
  const center = (node: string): XY => {
    const el = box.current!.querySelector(`[data-node="${node}"]`)!.getBoundingClientRect();
    return local(el.left + el.width / 2, el.top + el.height / 2);
  };
  /** The node under the pen, or the nearest one if the line ends close to it. */
  function nodeAt(x: number, y: number): string | null {
    const hit = document.elementFromPoint(x, y)?.closest("[data-node]")?.getAttribute("data-node");
    if (hit) return hit;
    const p = local(x, y);
    let best: string | null = null;
    let bd: number = CONFIG.quiz.connectSnapPx;
    for (const n of ["letter", ...pics.map((_, i) => `pic-${i}`)]) {
      const c = center(n);
      const d = Math.hypot(c[0] - p[0], c[1] - p[1]);
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  }
  const picKey = (i: number) => wordKey(lk(pics[i].ch), pics[i].word);

  function tapNode(node: string) {
    sfx.tap();
    if (node === "letter") say(`${k}_say`);
    else say(picKey(Number(node.slice(4))));
  }

  function link(i: number) {
    if (done.current || linked.some((l) => l.i === i)) return;
    const ok = pics[i].ch === item;
    onAnswer(item, ok, linked.length + misses + 1);
    const p = pics[i];
    if (ok) {
      const next = [...linked, { i, a: center("letter"), b: center(`pic-${i}`) }];
      setLinked(next);
      sfx.coin();
      if (next.length >= targets) {
        done.current = true;
        cheer();
        praise([picKey(i)]);
        setTimeout(() => onDone({ accuracy: 1, outcomes: [] }), 1800);
      } else say([picKey(i), likeKey(k, p.word)]);
      return;
    }
    const m = misses + 1;
    setMisses(m);
    setWrong(i);
    setTimeout(() => setWrong(null), 500);
    mistake(m, [picKey(i), ...prompt]);
  }

  function down(e: React.PointerEvent) {
    const node = (e.target as Element).closest("[data-node]")?.getAttribute("data-node");
    if (!node) return;
    box.current!.setPointerCapture(e.pointerId);
    const a = center(node);
    setDrag({ start: node, a, b: local(e.clientX, e.clientY), moved: false });
  }
  function move(e: React.PointerEvent) {
    if (!drag) return;
    const b = local(e.clientX, e.clientY);
    setDrag({ ...drag, b, moved: drag.moved || Math.hypot(b[0] - drag.a[0], b[1] - drag.a[1]) > CONFIG.quiz.connectMinDragPx });
  }
  function up(e: React.PointerEvent) {
    if (!drag) return;
    const d = drag;
    setDrag(null);
    if (!d.moved) return tapNode(d.start);
    const end = nodeAt(e.clientX, e.clientY);
    if (!end || end === d.start) return;
    // A line counts in either direction: letter → picture or picture → letter.
    if (d.start === "letter" && end.startsWith("pic-")) link(Number(end.slice(4)));
    else if (end === "letter" && d.start.startsWith("pic-")) link(Number(d.start.slice(4)));
  }

  return (
    <div ref={box} className="relative flex h-full touch-none select-none flex-col items-center justify-center gap-[9vh]" aria-label="connect"
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)}>
      <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
        {linked.map((l) => <line key={l.i} x1={l.a[0]} y1={l.a[1]} x2={l.b[0]} y2={l.b[1]} stroke="#4ade80" strokeWidth="12" strokeLinecap="round" />)}
        {drag?.moved && <line x1={drag.a[0]} y1={drag.a[1]} x2={drag.b[0]} y2={drag.b[1]} stroke="#fde047" strokeWidth="10" strokeLinecap="round" strokeDasharray="2 18" />}
      </svg>
      <div className="flex items-center gap-6">
        <div data-node="letter" aria-label="connect-letter" className="relative z-10 flex h-[28vh] w-[28vh] items-center justify-center rounded-[2rem] bg-white text-indigo-900 shadow-2xl ring-8 ring-yellow-300">
          <LetterGlyph ch={item} size="20vh" />
        </div>
        <button type="button" aria-label="replay" onClick={() => say(prompt)} onPointerDown={(e) => e.stopPropagation()}
          className="relative z-10 flex h-20 w-20 items-center justify-center rounded-full bg-white/25 text-4xl ring-4 ring-white/50 active:scale-95">🔊</button>
      </div>
      <div className="flex gap-[1.6vw]">
        {pics.map((p, i) => {
          const on = linked.some((l) => l.i === i);
          const hint = misses >= 2 && p.ch === item && !on;
          return (
            <div key={i} data-node={`pic-${i}`} aria-label={`connect-pic-${p.ch}`} data-linked={on || undefined}
              className={`relative z-10 flex h-[17vh] w-[17vh] items-center justify-center rounded-3xl text-[11vh] shadow-xl transition ${on ? "bg-green-100 ring-[6px] ring-green-400" : "bg-white/90"} ${wrong === i ? "wiggle" : ""} ${hint ? "golden-glow" : ""}`}>
              {LETTER_BY_CH[p.ch].words[p.word].pic}
            </div>
          );
        })}
      </div>
    </div>
  );
}
