import { expect, test, type Page } from "@playwright/test";
import { TRACKS } from "../config/tracks";
import { startGame } from "./helpers";

test.setTimeout(120_000);

async function runTrack(page: Page, pts: readonly (readonly [number, number])[]) {
  await page.getByTestId("track-canvas").evaluate(async (el, pts) => {
    const r = el.getBoundingClientRect();
    const at = (p: readonly [number, number]) => ({ clientX: r.left + (p[0] / 160) * r.width, clientY: r.top + (p[1] / 100) * r.height });
    const fire = (type: string, p: readonly [number, number]) =>
      el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 9, pointerType: "pen", isPrimary: true, ...at(p) }));
    fire("pointerdown", pts[0]);
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]];
      const steps = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3));
      for (let t = 1; t <= steps; t++) {
        fire("pointermove", [a[0] + ((b[0] - a[0]) * t) / steps, a[1] + ((b[1] - a[1]) * t) / steps]);
        await new Promise((res) => setTimeout(res, 8));
      }
    }
    fire("pointerup", pts[pts.length - 1]);
  }, pts);
}

test("first track: the hero runs after the pen and the next track opens", async ({ page }) => {
  await startGame(page, "track", "track");
  await expect(page.getByTestId("track")).toHaveAttribute("data-track", "1");
  await runTrack(page, TRACKS[0].points);
  await expect(page.getByTestId("reward")).toBeVisible({ timeout: 20_000 });
  await page.getByTestId("continue").click();
  await page.getByTestId("home").click();
  // next visit offers track 2
  await page.getByTestId("place-track").click();
  await page.getByTestId("place-track").click();
  await page.getByTestId("game-track").click();
  await page.getByTestId("game-track").click();
  await expect(page.getByTestId("track")).toHaveAttribute("data-track", "2");
});

test("finger/palm does not draw on the track", async ({ page }) => {
  await startGame(page, "track", "track");
  await page.getByTestId("track-canvas").evaluate((el) => {
    const r = el.getBoundingClientRect();
    for (const type of ["pointerdown", "pointermove", "pointerup"])
      el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 3, pointerType: "touch", clientX: r.right - 20, clientY: r.top + r.height / 2 }));
  });
  await page.waitForTimeout(800);
  await expect(page.getByTestId("reward")).toHaveCount(0);
});

test("maze", async ({ page }) => {
  await startGame(page, "track", "maze");
  const id = Number(await page.getByTestId("track").getAttribute("data-track"));
  await runTrack(page, TRACKS[id - 1].points);
  await expect(page.getByTestId("reward")).toBeVisible({ timeout: 30_000 });
});

test("connect the dots shape", async ({ page }) => {
  await startGame(page, "track", "dots");
  const n = await page.getByTestId("dot").count();
  for (let i = 0; i < n; i++) await page.locator(`[data-testid="dot"][data-index="${i}"]`).dispatchEvent("pointerdown");
  await expect(page.getByTestId("reward")).toBeVisible({ timeout: 20_000 });
});
