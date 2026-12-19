"use client";
// Parent-added words (SPEC S19): a word for a letter with an emoji or a photo, kept on the
// tablet and spoken with the device's Hebrew TTS until it is recorded in a later version.
import { useState } from "react";
import { GAME } from "@/config/game";
import { LETTERS, LETTER_ORDER } from "@/config/letters";
import { getVoice } from "@/lib/audio";
import { ttsLine } from "@/lib/audio/queue";
import { newId } from "@/lib/events";
import { useGameData } from "../data";
import { WordPic } from "../games/words";
import { Btn, Section, useAct } from "./shared";

/** Shrinks a photo to a small JPEG data URL so it fits in the saved state. */
async function shrink(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, GAME.parent.photoPx / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", GAME.parent.photoQuality);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function Words() {
  const { state, change } = useGameData();
  const act = useAct();
  const [letter, setLetter] = useState(LETTER_ORDER[0]);
  const [say, setSay] = useState("");
  const [pic, setPic] = useState("");
  const [err, setErr] = useState("");

  const add = () =>
    act(() => {
      const word = say.trim();
      if (!word || !pic) {
        setErr("צריך מילה ואמוג'י או תמונה");
        return;
      }
      setErr("");
      void change((s) => ({ state: { ...s, customWords: [...s.customWords, { id: newId(), letter, say: word, pic }] } }));
      setSay("");
      setPic("");
    });
  const remove = (id: string) => act(() => change((s) => ({ state: { ...s, customWords: s.customWords.filter((w) => w.id !== id) } })));
  const hear = (l: string, w: string) => getVoice().say(ttsLine(`${LETTERS[l].name}, כְּמוֹ ${w}`));

  return (
    <div className="flex flex-col gap-4">
      <Section title="הוספת מילה לאות">
        <div className="flex flex-wrap items-center gap-3 text-lg">
          <label className="flex items-center gap-2">
            אות
            <select className="rounded bg-slate-700 p-2 text-2xl" value={letter} onChange={(e) => setLetter(e.target.value)} data-testid="word-letter">
              {LETTER_ORDER.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </label>
          <input className="rounded bg-slate-700 p-2" placeholder="מילה (למשל סבתא)" value={say} onChange={(e) => setSay(e.target.value)} data-testid="word-say" />
          <input className="w-24 rounded bg-slate-700 p-2 text-center text-2xl" placeholder="🙂" value={pic.startsWith("data:") ? "" : pic} onChange={(e) => setPic(e.target.value.trim())} data-testid="word-emoji" />
          <label className="cursor-pointer rounded-xl bg-slate-600 px-3 py-2">
            📷 תמונה
            <input
              type="file"
              accept="image/*"
              className="hidden"
              data-testid="word-photo"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) setPic(await shrink(f).catch(() => ""));
              }}
            />
          </label>
          {pic && <span className="text-4xl"><WordPic pic={pic} size="3rem" /></span>}
          <Btn testId="word-add" tone="main" onClick={add}>הוספה</Btn>
        </div>
        {err && <p className="mt-2 text-amber-300">{err}</p>}
        <p className="mt-2 text-sm text-slate-400">המילה נשמעת בקול הקראה של הטאבלט עד שתוקלט בקול שלך. היא מופיעה במשחקי התמונות של האות. תמונות נשמרות רק בטאבלט.</p>
      </Section>

      <Section title="מילים שהוספת">
        {state.customWords.length === 0 && <p className="text-slate-400">עוד לא נוספו מילים</p>}
        <ul className="flex flex-col gap-2" data-testid="word-list">
          {state.customWords.map((w) => (
            <li key={w.id} className="flex items-center gap-3 text-lg">
              <b className="text-2xl">{w.letter}</b>
              <span className="text-3xl"><WordPic pic={w.pic} size="2.5rem" /></span>
              <span>{w.say}</span>
              <Btn onClick={() => hear(w.letter, w.say)}>🔊</Btn>
              <Btn tone="danger" onClick={() => remove(w.id)}>מחיקה</Btn>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
