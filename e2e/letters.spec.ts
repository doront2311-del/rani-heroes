import { expect, test } from "@playwright/test";
import { dragTo, playMission, solvePuzzle, startLetterGame } from "./helpers";

test.setTimeout(120_000);

const reward = (page: import("@playwright/test").Page) => expect(page.getByTestId("reward")).toBeVisible({ timeout: 20_000 });

test("catch the letter", async ({ page }) => {
  await startLetterGame(page, "catch");
  await playMission(page);
});

test("which picture", async ({ page }) => {
  await startLetterGame(page, "picquiz");
  await playMission(page);
});

test("letter puzzle", async ({ page }) => {
  await startLetterGame(page, "puzzle");
  for (let r = 0; r < 2; r++) {
    await expect(page.getByTestId("puzzle")).toBeVisible();
    await solvePuzzle(page);
    if (r === 0) await expect(page.getByTestId("progress").locator("span").nth(1)).toHaveClass(/bg-sky-300/, { timeout: 15_000 });
  }
  await reward(page);
});

test("sound board", async ({ page }) => {
  await startLetterGame(page, "board");
  const tiles = page.getByTestId("tile");
  for (let i = 0; i < (await tiles.count()); i++) await tiles.nth(i).click();
  await reward(page);
});

test("drag picture to letter (wrong drop slides back)", async ({ page }) => {
  await startLetterGame(page, "drag");
  const total = await page.getByTestId("progress").locator("span").count();
  for (let i = 0; i < total; i++) {
    await expect(page.getByTestId("drag-piece")).toBeVisible();
    if (i === 0) await dragTo(page, page.getByTestId("drag-piece"), page.locator('[data-testid="drop-target"][data-correct="false"]'));
    await dragTo(page, page.getByTestId("drag-piece"), page.locator('[data-testid="drop-target"][data-correct="true"]'));
    if (i + 1 < total) await expect(page.getByTestId("progress").locator("span").nth(i + 1)).toHaveClass(/bg-sky-300/, { timeout: 15_000 });
  }
  await reward(page);
});

test("memory letter ↔ picture", async ({ page }) => {
  await startLetterGame(page, "memory");
  const cards = page.getByTestId("card");
  const pairs = [...new Set(await cards.evaluateAll((els) => els.map((e) => e.getAttribute("data-pair")!)))];
  for (const p of pairs) {
    const two = page.locator(`[data-testid="card"][data-pair="${p}"]`);
    await two.nth(0).click();
    await two.nth(1).click();
    await expect(two.nth(0)).toHaveAttribute("data-shown", "true");
  }
  await reward(page);
});
