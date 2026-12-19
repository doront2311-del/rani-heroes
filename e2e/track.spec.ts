import { expect, test } from "@playwright/test";
import { TRACKS } from "../config/tracks";
import { runTrack, startGame } from "./helpers";

test.setTimeout(120_000);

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
