import { expect, test, type Page } from "@playwright/test";
import { NUMBERS } from "../config/numbers";
import { drawOnBoard, playMission, startGame } from "./helpers";

test.setTimeout(150_000);

const reward = (page: Page) => expect(page.getByTestId("reward")).toBeVisible({ timeout: 30_000 });
const nextDot = (page: Page, i: number) => expect(page.getByTestId("progress").locator("span").nth(i)).toHaveClass(/bg-sky-300/, { timeout: 20_000 });

test("write the number with the pen", async ({ page }) => {
  await startGame(page, "numbers", "trace");
  for (let r = 0; r < 4; r++) {
    await drawOnBoard(page, NUMBERS[1].strokes);
    if (r < 3) await nextDot(page, r + 1);
  }
  await reward(page);
});

for (const g of ["count", "catch", "add"]) {
  test(`numbers ${g}`, async ({ page }) => {
    await startGame(page, "numbers", g);
    await playMission(page);
  });
}

test("addition shows pictures at level 1 and only uses sums ≤ 10", async ({ page }) => {
  await startGame(page, "numbers", "add");
  await expect(page.getByTestId("addition")).toHaveAttribute("data-digits", "false");
  const vals = await page.getByTestId("choice").allTextContents();
  expect(new Set(vals).size).toBe(3);
  for (const v of vals) expect(Number(v)).toBeLessThanOrEqual(10);
});

test("connect the dots 1 → 10 (a wrong dot just wiggles)", async ({ page }) => {
  await startGame(page, "numbers", "dots");
  await page.locator('[data-testid="dot"][data-index="5"]').dispatchEvent("pointerdown");
  for (let i = 0; i < 10; i++) await page.locator(`[data-testid="dot"][data-index="${i}"]`).dispatchEvent("pointerdown");
  await reward(page);
});

test("dice race", async ({ page }) => {
  await startGame(page, "numbers", "dice");
  const total = await page.getByTestId("progress").locator("span").count();
  for (let i = 0; i < total; i++) {
    await page.getByTestId("roll").click();
    const target = await page.getByTestId("dice-race").getAttribute("data-target");
    await page.locator(`[data-testid="cell"][data-index="${target}"]`).click();
    if (i + 1 < total) await nextDot(page, i + 1);
  }
  await reward(page);
});
