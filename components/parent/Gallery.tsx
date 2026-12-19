"use client";
// Writing gallery (SPEC S20): his free writing, one sample per letter per week, first week next to a later one.
import { useEffect, useState } from "react";
import { GAME } from "@/config/game";
import { LETTER_ORDER } from "@/config/letters";
import { pairSamples } from "@/lib/parent/metrics";
import { getAll, type TraceSample } from "@/lib/store/db";
import { Section } from "./shared";

function Drawing({ s }: { s: TraceSample }) {
  return (
    <figure className="flex flex-col items-center">
      <svg viewBox="0 0 100 100" className="h-28 w-28 rounded-lg bg-white" data-testid="sample">
        {s.strokes.map((st, i) => (
          <polyline key={i} points={st.map((p) => p.join(",")).join(" ")} fill="none" stroke="#0369a1" strokeWidth={GAME.trace.inkWidth} strokeLinecap="round" strokeLinejoin="round" />
        ))}
      </svg>
      <figcaption className="text-sm text-slate-400">{s.week}</figcaption>
    </figure>
  );
}

export default function Gallery() {
  const [samples, setSamples] = useState<TraceSample[] | null>(null);
  useEffect(() => {
    getAll<TraceSample>("samples").then(setSamples, () => setSamples([]));
  }, []);
  if (!samples) return <p>טוען…</p>;
  const items = [...LETTER_ORDER, ...Array.from({ length: 10 }, (_, i) => String(i + 1))].filter((it) => samples.some((s) => s.item === it));
  return (
    <Section title={`גלריית כתיבה: שבוע ראשון מול ${GAME.parent.galleryWeeksApart} שבועות אחרי`}>
      {items.length === 0 && <p className="text-slate-400">עוד אין דוגמאות. דוגמה נשמרת בכל פעם שרני כותב בלי עזרה (הסיבוב האחרון בכתיבה).</p>}
      <div className="grid grid-cols-3 gap-4" data-testid="gallery">
        {items.map((it) => {
          const [a, b] = pairSamples(samples.filter((s) => s.item === it), GAME.parent.galleryWeeksApart);
          return (
            <div key={it} className="flex items-center gap-2 rounded-xl bg-slate-700 p-2" data-testid={`gallery-${it}`}>
              <b className="text-3xl">{it}</b>
              <Drawing s={a} />
              {b ? <Drawing s={b} /> : <span className="text-sm text-slate-400">עוד אין שבוע נוסף</span>}
            </div>
          );
        })}
      </div>
    </Section>
  );
}
