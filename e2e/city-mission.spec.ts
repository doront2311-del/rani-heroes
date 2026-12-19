import { expect, test } from "@playwright/test";
import { enter, openCity, playMission } from "./helpers";

test.setTimeout(90_000);

test("start → city → letters → mission → reward → home", async ({ page }) => {
  await openCity(page);
  for (const p of ["letters", "numbers", "english", "track", "shop", "album"]) {
    await expect(page.getByTestId(`place-${p}`)).toBeVisible();
  }

  await enter(page.getByTestId("place-letters"));
  await expect(page.getByTestId("world")).toHaveAttribute("data-world", "letters");

  await enter(page.getByTestId("game-picquiz"));
  await expect(page.getByTestId("mission")).toBeVisible();
  // a wrong answer never ends the item and takes nothing away
  await playMission(page);
  const coins = Number(await page.getByTestId("coins").getAttribute("data-coins"));
  expect(coins).toBeGreaterThanOrEqual(1);

  await page.getByTestId("continue").dblclick(); // double tap pays once
  await expect(page.getByTestId("world")).toBeVisible();
  await expect(page.getByTestId("game-root")).toHaveAttribute("data-coins", String(coins));

  await page.getByTestId("home").click();
  await expect(page.getByTestId("city")).toBeVisible();
});

test("home inside a mission needs a long press", async ({ page }) => {
  await openCity(page);
  await enter(page.getByTestId("place-numbers"));
  await enter(page.getByTestId("game-count"));
  const home = page.getByTestId("home");
  await home.click();
  await expect(page.getByTestId("mission")).toBeVisible();
  await home.hover();
  await page.mouse.down();
  await page.waitForTimeout(1500);
  await page.mouse.up();
  await expect(page.getByTestId("city")).toBeVisible();
});

test("Home on the reward screen still credits the mission", async ({ page }) => {
  await openCity(page);
  await enter(page.getByTestId("place-numbers"));
  await enter(page.getByTestId("game-count"));
  await playMission(page);
  const earned = await page.getByTestId("coins").getAttribute("data-coins");
  await page.getByTestId("home").click();
  await expect(page.getByTestId("city")).toBeVisible();
  await expect(page.getByTestId("game-root")).toHaveAttribute("data-coins", earned!);
});
