// Pure helpers for the writing game: which guide each round shows and which input may draw.
export type Stage = "dots" | "ghost" | "blank";

/** Guide for round i of n. The plan is stretched to n rounds; the last round is always blank. */
export function stageFor(i: number, n: number, plan: readonly Stage[]): Stage {
  if (n <= 0 || plan.length === 0) return "blank";
  if (i >= n - 1) return "blank";
  const idx = Math.min(plan.length - 2, Math.floor((i * (plan.length - 1)) / Math.max(1, n - 1)));
  return plan[Math.max(0, idx)];
}

/** Only a pen draws (palm and fingers leave no mark) unless the parent allowed fingers. Mouse is for desktop dev. */
export function canDraw(pointerType: string, allowFinger: boolean): boolean {
  if (pointerType === "pen" || pointerType === "mouse") return true;
  return pointerType === "touch" && allowFinger;
}

/** One step easier guide, used as a hint after mistakes. */
export function easier(stage: Stage): Stage {
  return stage === "blank" ? "ghost" : "dots";
}
