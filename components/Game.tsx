"use client";

/** Root of Rani's game. Phase 0: an empty landscape shell. */
export default function Game() {
  return (
    <main className="relative flex h-full w-full items-center justify-center" data-testid="game-root">
      <div className="h-32 w-32 rounded-full bg-sky-500" aria-label="play" />
      <div className="rotate-hint absolute inset-0 items-center justify-center bg-slate-900 text-6xl">
        ⟲
      </div>
    </main>
  );
}
