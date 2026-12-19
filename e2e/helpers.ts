import { expect, type Locator, type Page } from "@playwright/test";

/** Two taps: the first speaks, the second enters (SPEC S1). */
export async function enter(target: Locator) {
  await target.click();
  await expect(target).toHaveAttribute("data-armed", "true");
  await target.click();
}

export async function openCity(page: Page) {
  await page.goto("/?nosw");
  await page.getByTestId("start").click();
  const intro = page.getByTestId("intro");
  await intro.click(); // skip hello
  await expect(intro).toHaveAttribute("data-step", "grip");
  await intro.click(); // skip grip
  await expect(page.getByTestId("city")).toBeVisible();
}

/** Answer every item of the current mission; the first item gets one wrong answer first. */
export async function playMission(page: Page) {
  const progress = page.getByTestId("progress").locator("span");
  const total = await progress.count();
  for (let i = 0; i < total; i++) {
    const choices = page.getByTestId("choice");
    await expect(choices.first()).toBeEnabled();
    if (i === 0) await page.locator('[data-testid="choice"][data-correct="false"]').first().click();
    await page.locator('[data-testid="choice"][data-correct="true"]').dblclick(); // double tap counts once
    if (i + 1 < total) await expect(progress.nth(i + 1)).toHaveClass(/bg-sky-300/, { timeout: 15_000 });
  }
  await expect(page.getByTestId("reward")).toBeVisible({ timeout: 15_000 });
}

type Pt = readonly [number, number];

/** Draw strokes (100x100 box units) on the trace canvas with synthetic pointer events of a given type. */
export async function drawOnBoard(page: Page, strokes: readonly (readonly Pt[])[], pointerType: "pen" | "touch" = "pen") {
  await page.getByTestId("trace-canvas").evaluate(
    (el, { strokes, pointerType }) => {
      const r = el.getBoundingClientRect();
      const at = (p: Pt) => ({ clientX: r.left + (p[0] / 100) * r.width, clientY: r.top + (p[1] / 100) * r.height });
      const fire = (type: string, p: Pt) =>
        el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 7, pointerType, isPrimary: true, ...at(p) }));
      for (const s of strokes) {
        fire("pointerdown", s[0]);
        for (let i = 1; i < s.length; i++) {
          const [a, b] = [s[i - 1], s[i]];
          for (let t = 1; t <= 10; t++) fire("pointermove", [a[0] + ((b[0] - a[0]) * t) / 10, a[1] + ((b[1] - a[1]) * t) / 10]);
        }
        fire("pointerup", s[s.length - 1]);
      }
    },
    { strokes, pointerType },
  );
}

/** Sum of ink alpha on the canvas (0 = nothing drawn). */
export async function inkAmount(page: Page): Promise<number> {
  return page.getByTestId("trace-canvas").evaluate((el) => {
    const c = el as HTMLCanvasElement;
    const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
    let sum = 0;
    for (let i = 3; i < d.length; i += 4) sum += d[i];
    return sum;
  });
}
