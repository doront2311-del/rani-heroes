import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { TRACKS } from "../config/tracks";
import { enter, playMission, runTrack } from "./helpers";

// These tests use the real service worker (no ?nosw) and edit out/sw.js: run one at a time.
test.describe.configure({ mode: "serial" });
test.setTimeout(240_000);

const SW = join(process.cwd(), "out", "sw.js");

/** Wait until the worker controls the page and every file of precache.json is cached. */
async function fullyCached(page: Page) {
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller), { timeout: 30_000 }).toBe(true);
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          const { files } = await (await fetch("/precache.json", { cache: "no-store" })).json();
          const names = (await caches.keys()).filter((k) => k.startsWith("rani-heroes-"));
          if (names.length !== 1) return `caches: ${names.join(",")}`;
          const keys = await (await caches.open(names[0])).keys();
          return keys.length >= files.length ? "ok" : `${keys.length}/${files.length}`;
        }),
      { timeout: 120_000, intervals: [1000] },
    )
    .toBe("ok");
}

const count = (page: Page, store: string) =>
  page.evaluate(
    (store) =>
      new Promise<number>((res) => {
        const r = indexedDB.open("rani-heroes");
        r.onsuccess = () => {
          const q = r.result.transaction(store).objectStore(store).count();
          q.onsuccess = () => res(q.result);
        };
      }),
    store,
  );

async function toCity(page: Page) {
  await page.getByTestId("start").click();
  const intro = page.getByTestId("intro");
  await intro.click();
  await expect(intro).toHaveAttribute("data-step", "grip");
  await intro.click();
  await expect(page.getByTestId("city")).toBeVisible();
}

async function mission(page: Page, world: string, game: string) {
  await enter(page.getByTestId(`place-${world}`));
  await enter(page.getByTestId(`game-${game}`));
  await expect(page.getByTestId("mission")).toHaveAttribute("data-game", game);
  if (game === "track") {
    await runTrack(page, TRACKS[0].points);
    await expect(page.getByTestId("reward")).toBeVisible({ timeout: 20_000 });
  } else await playMission(page);
  await page.getByTestId("continue").dblclick();
  await page.getByTestId("home").click();
  await expect(page.getByTestId("city")).toBeVisible();
}

test("first load caches everything; a session in every world in flight mode survives a refresh", async ({ page, context }) => {
  await page.goto("/?allgames");
  await fullyCached(page);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByTestId("game-root")).toHaveAttribute("data-ready", "true");
  // Voice files come from the cache too.
  expect(await page.evaluate(async () => (await fetch("/audio/praise_0.mp3")).status)).toBe(200);

  await toCity(page);
  await mission(page, "letters", "picquiz");
  await mission(page, "numbers", "count");
  await mission(page, "english", "where");
  await mission(page, "track", "track");
  const results = await count(page, "results");
  const coins = await page.getByTestId("game-root").getAttribute("data-coins");
  expect(results).toBeGreaterThan(0);
  expect(Number(coins)).toBeGreaterThan(0);

  await page.reload();
  await expect(page.getByTestId("game-root")).toHaveAttribute("data-ready", "true");
  await expect(page.getByTestId("game-root")).toHaveAttribute("data-coins", coins!);
  expect(await count(page, "results")).toBe(results);
  await toCity(page);
  await context.setOffline(false);
});

test("a new release waits for the start screen, then takes over without losing progress", async ({ page }) => {
  const original = readFileSync(SW, "utf8");
  try {
    await page.goto("/?allgames");
    await fullyCached(page);
    const oldCache = (await page.evaluate(() => caches.keys())).find((k) => k.startsWith("rani-heroes-"))!;
    await page.evaluate(
      () =>
        new Promise<void>((res) => {
          const r = indexedDB.open("rani-heroes");
          r.onsuccess = () => {
            const tx = r.result.transaction("kv", "readwrite");
            const kv = tx.objectStore("kv");
            const g = kv.get("state");
            g.onsuccess = () => kv.put({ ...(g.result ?? {}), coins: 77 }, "state");
            tx.oncomplete = () => res();
          };
        }),
    );
    await page.reload();
    await expect(page.getByTestId("game-root")).toHaveAttribute("data-coins", "77");
    await toCity(page);
    await page.evaluate(() => ((window as unknown as { __marker: number }).__marker = 1));

    // Publish a "new release" and let the page find it mid-session.
    writeFileSync(SW, original.replace(/const VERSION = "[^"]+";/, 'const VERSION = "e2e-next";'));
    await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())!.update());
    await expect.poll(() => page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())!.waiting), { timeout: 120_000 }).toBe(true);
    // Still the same page, still in the city: nothing was swapped under him.
    expect(await page.evaluate(() => (window as unknown as { __marker?: number }).__marker)).toBe(1);
    await expect(page.getByTestId("city")).toBeVisible();

    // Next open lands on the start screen: the new release takes over and the page reloads once.
    await page.reload();
    // The page reloads itself in the middle of this: retry through the navigation.
    await expect.poll(() => page.evaluate(() => caches.keys()).catch(() => null), { timeout: 60_000 }).toEqual(["rani-heroes-e2e-next"]);
    expect(oldCache).not.toBe("rani-heroes-e2e-next");
    await expect(page.getByTestId("game-root")).toHaveAttribute("data-ready", "true");
    await expect(page.getByTestId("game-root")).toHaveAttribute("data-coins", "77");
  } finally {
    writeFileSync(SW, original);
  }
});
