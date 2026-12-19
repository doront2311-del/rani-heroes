"use client";
// Engine E6 "drag to match": drag the picture onto the right target. A wrong drop slides back.
import { useRef, type ReactNode } from "react";
import type { Assist } from "@/lib/mission";
import { hit, useDrag } from "./useDrag";

export interface DropTarget {
  id: string;
  correct: boolean;
  content: ReactNode;
}

export default function DragMatch({
  piece,
  targets,
  assist,
  locked,
  onAnswer,
}: {
  piece: ReactNode;
  targets: DropTarget[];
  assist: Assist;
  locked: boolean;
  onAnswer: (correct: boolean) => void;
}) {
  const refs = useRef<Record<string, HTMLDivElement | null>>({});
  const { handlers, style } = useDrag((x, y) => {
    const t = targets.find((t) => hit(refs.current[t.id], x, y));
    if (!t) return false;
    onAnswer(t.correct);
    return t.correct;
  }, locked);

  return (
    <div className="flex flex-col items-center gap-16" data-testid="drag">
      <div className="flex gap-24">
        {targets.map((t) => (
          <div
            key={t.id}
            ref={(el) => {
              refs.current[t.id] = el;
            }}
            data-testid="drop-target"
            data-correct={t.correct}
            className={`flex h-48 w-48 items-center justify-center rounded-3xl border-8 border-dashed border-slate-400 text-[8rem] font-bold
              ${assist !== "none" && assist !== "retry" && t.correct ? "anim-glow border-yellow-300" : ""}
              ${assist === "together" && !t.correct ? "opacity-20" : ""}`}
          >
            {t.content}
          </div>
        ))}
      </div>
      <div
        {...handlers}
        style={style}
        data-testid="drag-piece"
        className="flex h-40 w-40 cursor-grab items-center justify-center rounded-3xl bg-white text-8xl shadow-xl"
      >
        {piece}
      </div>
    </div>
  );
}
