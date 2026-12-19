import { expect, test } from "@playwright/test";
import { enter, playMission, seedState } from "./helpers";

test.setTimeout(120_000);

test("short session: golden mission, soft limit, summary, shop, buy", async ({ page }) => {
  await seedState(page, { coins: 9 });
  await page.goto("/?nosw&allgames&sessionsec=3");
  await page.getByTestId("start").click();
  const intro = page.getByTestId("intro");
  await intro.click();
  await intro.click();
  await expect(page.getByTestId("city")).toBeVisible();
  // every world has a golden mission today
  await expect(page.getByTestId("place-letters")).toHaveClass(/anim-glow/);

  await page.waitForTimeout(3500); // soft limit passes in the city → "one more mission"
  await enter(page.getByTestId("place-letters"));
  await expect(page.getByTestId("today")).toHaveAttribute("data-golden", "true");
  await enter(page.getByTestId("game-picquiz"));
  await playMission(page);
  const coins = Number(await page.getByTestId("coins").getAttribute("data-coins"));
  expect(coins).toBeGreaterThanOrEqual(2); // golden doubles
  await page.getByTestId("continue").click();

  // the mission after the announcement ends the session
  await expect(page.getByTestId("summary")).toBeVisible({ timeout: 10_000 });
  await expect(page.getByTestId("summary")).toHaveAttribute("data-coins", String(coins));
  await expect(page.getByTestId("summary-stickers").locator(":scope > span")).toHaveCount(2); // sticker + gold sticker

  await page.getByTestId("summary-shop").click();
  await expect(page.getByTestId("shop")).toBeVisible();
  await enter(page.getByTestId("shop-cape"));
  await expect(page.getByTestId("shop-balance")).toHaveAttribute("data-coins", String(9 + coins - 10));

  // the session is over: home goes back to the start screen, and a new session begins from there
  await page.getByTestId("home").click();
  await page.getByTestId("start").click();
  await intro.click();
  await intro.click();
  // golden is done: the letters tower no longer glows; the album has the sticker
  await expect(page.getByTestId("place-letters")).not.toHaveClass(/anim-glow/);
  await enter(page.getByTestId("place-album"));
  await expect(page.locator('[data-testid="sticker"][data-got="true"]')).toHaveCount(1);
});
