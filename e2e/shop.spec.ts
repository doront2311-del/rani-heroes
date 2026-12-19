import { expect, test, type Page } from "@playwright/test";
import { enter, openCity, playMission, seedState } from "./helpers";

test.setTimeout(120_000);

async function openShop(page: Page, patch: Record<string, unknown>) {
  await seedState(page, patch);
  await openCity(page, { reload: true });
  await enter(page.getByTestId("place-shop"));
  await expect(page.getByTestId("shop")).toBeVisible();
}
const balance = (page: Page) => page.getByTestId("shop-balance");

test("not enough bolts: nothing is bought", async ({ page }) => {
  await openShop(page, { coins: 5 });
  await enter(page.getByTestId("shop-cape"));
  await page.waitForTimeout(500);
  await expect(balance(page)).toHaveAttribute("data-coins", "5");
});

test("buy once: rapid taps charge one time", async ({ page }) => {
  await openShop(page, { coins: 25 });
  const cape = page.getByTestId("shop-cape");
  await cape.click();
  await cape.evaluate((el) => {
    (el as HTMLElement).click();
    (el as HTMLElement).click();
    (el as HTMLElement).click();
  });
  await expect(balance(page)).toHaveAttribute("data-coins", "15");
  await page.waitForTimeout(500);
  await expect(balance(page)).toHaveAttribute("data-coins", "15");
  // survives a reload
  await openCity(page, { reload: true });
  await expect(page.getByTestId("game-root")).toHaveAttribute("data-coins", "15");
});

test("locked item can't be bought even with bolts", async ({ page }) => {
  await openShop(page, { coins: 100 });
  await enter(page.getByTestId("shop-glasses"));
  await page.waitForTimeout(500);
  await expect(balance(page)).toHaveAttribute("data-coins", "100");
});

test("level from any hero opens items; buy a hero, dress it", async ({ page }) => {
  await openShop(page, { coins: 60, heroes: { sufa: { stars: 30 } } });
  await enter(page.getByTestId("shop-hero_nitzotz"));
  await expect(balance(page)).toHaveAttribute("data-coins", "30");
  await enter(page.getByTestId("shop-cape"));
  await expect(balance(page)).toHaveAttribute("data-coins", "20");
  // new hero starts at level 1, glasses (level 2) stay open
  await page.getByTestId("dress").click();
  await page.getByTestId("pick-nitzotz").click();
  await expect(page.getByTestId("pick-nitzotz")).toHaveAttribute("data-active", "true");
  await page.getByTestId("wear-cape").click();
  await expect(page.getByTestId("wear-cape")).toHaveAttribute("data-on", "true");
  await page.getByTestId("home").click();
  await enter(page.getByTestId("shop-glasses"));
  await expect(balance(page)).toHaveAttribute("data-coins", "8");
});

test("stars go to the active hero and a full bar levels up", async ({ page }) => {
  await seedState(page, { heroes: { sufa: { stars: 28 } } });
  await openCity(page, { reload: true });
  await expect(page.getByTestId("level-bar")).toHaveAttribute("data-level", "1");
  await enter(page.getByTestId("place-letters"));
  await enter(page.getByTestId("game-picquiz"));
  await playMission(page);
  // The mission is credited as the reward shows, so the level-up celebrates right there.
  await expect(page.getByTestId("level-up")).toHaveAttribute("data-level", "2");
});
