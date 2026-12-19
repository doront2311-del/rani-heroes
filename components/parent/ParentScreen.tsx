"use client";
// Parent screen (SPEC S11), opened only through the gate. Plain Hebrew text: this is for the
// parent, not for Rani. Visual design comes later.
import { useState } from "react";
import { GAME } from "@/config/game";
import { track } from "@/lib/events";
import { backupDue } from "@/lib/parent/metrics";
import { parentGate } from "@/lib/parent/gate";
import { now } from "@/lib/time";
import { useGameData } from "../data";
import Backup from "./Backup";
import Gallery from "./Gallery";
import ParentSettings from "./ParentSettings";
import Progress from "./Progress";
import { Btn, ParentLock, useAct } from "./shared";
import Words from "./Words";

const TABS = [
  { id: "progress", label: "התקדמות" },
  { id: "settings", label: "הגדרות" },
  { id: "words", label: "מילים" },
  { id: "gallery", label: "גלריית כתיבה" },
  { id: "data", label: "גיבוי ונתונים" },
] as const;
type Tab = (typeof TABS)[number]["id"];

export default function ParentScreen(props: {
  onClose: () => void;
  sessionActive: boolean;
  onExtend: () => void;
  onReplaceGolden: (world: string) => void;
  onCleared: () => void;
}) {
  const close = () => {
    parentGate.close();
    props.onClose();
  };
  return (
    <ParentLock value={close}>
      <Inner {...props} onClose={close} />
    </ParentLock>
  );
}

function Inner({ onClose, sessionActive, onExtend, onReplaceGolden, onCleared }: Parameters<typeof ParentScreen>[0]) {
  const { state } = useGameData();
  const act = useAct();
  const [tab, setTab] = useState<Tab>("progress");
  const [asked, setAsked] = useState(0);
  const [nowTs] = useState(now);
  const remind = backupDue(state.lastBackupAt, nowTs, GAME.backup.remindAfterDays);

  return (
    <div className="absolute inset-0 z-40 overflow-y-auto bg-slate-900 p-4 text-white" dir="rtl" data-testid="parent">
      <header className="mb-4 flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-bold">מסך הורה</h1>
        <Btn
          tone="main"
          testId="asked-to-play"
          onClick={() =>
            act(() => {
              track("parent_asked_to_play", {});
              setAsked((n) => n + 1);
            })
          }
        >
          🙋 רני ביקש לשחק{asked ? ` (נרשם ${asked})` : ""}
        </Btn>
        <div className="flex-1" />
        <Btn testId="parent-close" onClick={onClose}>סגירה ✕</Btn>
      </header>
      {remind && (
        <p className="mb-4 rounded-xl bg-amber-800/70 p-3" data-testid="backup-reminder">
          לא היה גיבוי {GAME.backup.remindAfterDays} יום. כדאי לייצא גיבוי בלשונית &quot;גיבוי ונתונים&quot;.
        </p>
      )}
      <nav className="mb-4 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Btn key={t.id} testId={`tab-${t.id}`} tone={tab === t.id ? "main" : "plain"} onClick={() => act(() => setTab(t.id))}>
            {t.label}
          </Btn>
        ))}
      </nav>
      {tab === "progress" && <Progress refreshKey={asked} />}
      {tab === "settings" && <ParentSettings sessionActive={sessionActive} onExtend={onExtend} onReplaceGolden={onReplaceGolden} />}
      {tab === "words" && <Words />}
      {tab === "gallery" && <Gallery />}
      {tab === "data" && <Backup onCleared={onCleared} />}
    </div>
  );
}
