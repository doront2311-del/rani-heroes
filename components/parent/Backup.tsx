"use client";
// Backup and data (SPEC S12, S11): export everything to a JSON file, import it back after a
// confirm, delete everything after a confirm. The tablet is the only copy, so backups matter.
import { useState } from "react";
import { dayOf } from "@/lib/learning";
import { clearAll, exportAll, importAll, isBackup, type Backup as BackupFile } from "@/lib/store/db";
import { now } from "@/lib/time";
import { useGameData } from "../data";
import { Btn, Section, useAct } from "./shared";

const fmt = (ts?: number) => (ts ? new Date(ts).toLocaleDateString("he-IL") : "אף פעם");

export default function Backup({ onCleared }: { onCleared: () => void }) {
  const { state, change, reload } = useGameData();
  const act = useAct();
  const [pending, setPending] = useState<BackupFile | null>(null);
  const [msg, setMsg] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const doExport = () =>
    act(async () => {
      const t = now();
      let data: BackupFile;
      try {
        data = await exportAll(t);
      } catch {
        setMsg("הייצוא נכשל. נסו שוב.");
        return;
      }
      data.state = { ...data.state, lastBackupAt: t };
      const blob = new Blob([JSON.stringify(data)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `rani-heroes-backup-${dayOf(t)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
      // Only after the file was handed to the browser: a failed export never hides the reminder.
      await change((s) => ({ state: { ...s, lastBackupAt: t } }));
      setMsg("הגיבוי ירד לתיקיית ההורדות");
    });

  const pick = async (f: File | undefined) => {
    if (!f) return;
    setMsg("");
    try {
      const parsed: unknown = JSON.parse(await f.text());
      if (!isBackup(parsed)) throw new Error("bad");
      setPending(parsed);
    } catch {
      setPending(null);
      setMsg("הקובץ הזה לא גיבוי של המשחק. שום דבר לא השתנה.");
    }
  };

  const doImport = () =>
    act(async () => {
      if (!pending) return;
      try {
        await importAll(pending);
        await reload();
        setMsg("הגיבוי שוחזר");
      } catch {
        setMsg("השחזור נכשל. שום דבר לא השתנה.");
      }
      setPending(null);
    });

  const doDelete = () =>
    act(async () => {
      await clearAll();
      await reload();
      setConfirmDelete(false);
      onCleared();
    });

  return (
    <div className="flex flex-col gap-4">
      <Section title="גיבוי">
        <p className="mb-2">כל הנתונים נמצאים רק בטאבלט הזה. גיבוי אחרון: <b data-testid="last-backup">{fmt(state.lastBackupAt)}</b></p>
        <div className="flex flex-wrap items-center gap-2">
          <Btn tone="main" testId="export" onClick={doExport}>ייצוא גיבוי (קובץ)</Btn>
          <label className="cursor-pointer rounded-xl bg-slate-600 px-4 py-2 text-lg">
            ייבוא גיבוי…
            <input type="file" accept="application/json,.json" className="hidden" data-testid="import-file" onChange={(e) => void pick(e.target.files?.[0])} />
          </label>
        </div>
        {pending && (
          <div className="mt-3 rounded-xl bg-amber-900/60 p-3" data-testid="import-confirm">
            <p>
              לשחזר את הגיבוי מ־{fmt(pending.exportedAt)}? כל מה שיש עכשיו בטאבלט יוחלף בו ({pending.results.length} תוצאות).
            </p>
            <div className="mt-2 flex gap-2">
              <Btn tone="danger" testId="import-yes" onClick={doImport}>כן, לשחזר</Btn>
              <Btn onClick={() => setPending(null)}>ביטול</Btn>
            </div>
          </div>
        )}
        {msg && <p className="mt-2 text-amber-200" data-testid="backup-msg">{msg}</p>}
      </Section>

      <Section title="מחיקת כל הנתונים">
        <p className="mb-2 text-slate-300">מוחק התקדמות, ברקים, קניות, מילים, תמונות ודוגמאות כתיבה. אי אפשר לבטל (אלא אם יש גיבוי).</p>
        {!confirmDelete ? (
          <Btn tone="danger" testId="delete-all" onClick={() => act(() => setConfirmDelete(true))}>מחיקת הכול…</Btn>
        ) : (
          <div className="flex items-center gap-2">
            <span>בטוח?</span>
            <Btn tone="danger" testId="delete-yes" onClick={doDelete}>כן, למחוק הכול</Btn>
            <Btn onClick={() => setConfirmDelete(false)}>ביטול</Btn>
          </div>
        )}
      </Section>
    </div>
  );
}
