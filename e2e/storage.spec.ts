import { expect, test, type Page } from "@playwright/test";
import { enter, openCity, playMission } from "./helpers";

test.setTimeout(180_000);

const countStore = (page: Page, store: string) =>
  page.evaluate(
    (store) =>
      new Promise<number>((res, rej) => {
        const r = indexedDB.open("rani-heroes");
        r.onsuccess = () => {
          const q = r.result.transaction(store).objectStore(store).count();
          q.onsuccess = () => res(q.result);
          q.onerror = () => rej(q.error);
        };
        r.onerror = () => rej(r.error);
      }),
    store,
  );

test("results played offline are all saved, exactly once, after a reload", async ({ page, context }) => {
  await openCity(page);
  await expect(page.getByTestId("game-root")).toHaveAttribute("data-ready", "true");
  await context.setOffline(true);

  let played = 0;
  let coins = 0;
  while (played < 20) {
    await enter(page.getByTestId("place-numbers"));
    await enter(page.getByTestId("game-count"));
    played += await page.getByTestId("progress").locator("span").count();
    await playMission(page);
    coins += Number(await page.getByTestId("coins").getAttribute("data-coins"));
    await page.getByTestId("continue").dblclick();
    await page.getByTestId("home").click();
    await expect(page.getByTestId("city")).toBeVisible();
  }
  await expect.poll(() => countStore(page, "results")).toBe(played);

  await context.setOffline(false);
  await page.reload();
  await expect(page.getByTestId("game-root")).toHaveAttribute("data-ready", "true");
  expect(await countStore(page, "results")).toBe(played);
  await expect(page.getByTestId("game-root")).toHaveAttribute("data-coins", String(coins));
  // numbers progress was saved: today's number is no longer only "1"
  expect(await countStore(page, "progress")).toBeGreaterThan(0);
  expect(await countStore(page, "events")).toBeGreaterThan(0);
});
