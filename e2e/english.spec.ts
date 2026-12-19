import { expect, test, type Page } from "@playwright/test";
import { playMission, startGame } from "./helpers";

test.setTimeout(120_000);
const reward = (page: Page) => expect(page.getByTestId("reward")).toBeVisible({ timeout: 30_000 });

test("category sound board", async ({ page }) => {
  await startGame(page, "english", "board");
  const tiles = page.getByTestId("tile");
  for (let i = 0; i < (await tiles.count()); i++) await tiles.nth(i).click();
  await reward(page);
});

for (const g of ["where", "catch"]) {
  test(`english ${g}`, async ({ page }) => {
    await startGame(page, "english", g);
    await playMission(page);
  });
}

test("memory picture ↔ sound", async ({ page }) => {
  await startGame(page, "english", "memory");
  const pairs = [...new Set(await page.getByTestId("card").evaluateAll((els) => els.map((e) => e.getAttribute("data-pair")!)))];
  for (const p of pairs) {
    const two = page.locator(`[data-testid="card"][data-pair="${p}"]`);
    await two.nth(0).click();
    await two.nth(1).click();
  }
  await reward(page);
});

test("no English letters on screen", async ({ page }) => {
  await startGame(page, "english", "where");
  const text = await page.getByTestId("mission").innerText();
  expect(text).not.toMatch(/[A-Za-z]/);
});
