import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { enter, openCity, playMission } from "./helpers";

test.setTimeout(120_000);

async function holdGear(page: Page, ms: number) {
  const box = (await page.getByTestId("gear").boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(ms);
  await page.mouse.up();
}

async function answerGate(page: Page, right = true) {
  const q = (await page.getByTestId("gate-question").innerText()).match(/(\d+)\s*×\s*(\d+)/)!;
  const answer = String(Number(q[1]) * Number(q[2]) + (right ? 0 : 1));
  for (const d of answer) await page.getByTestId(`gate-key-${d}`).click();
  await page.getByTestId("gate-key-ok").click();
}

async function openParent(page: Page) {
  await holdGear(page, 3300);
  await expect(page.getByTestId("gate")).toBeVisible();
  await answerGate(page);
  await expect(page.getByTestId("parent")).toBeVisible();
}

const idb = <T,>(page: Page, store: string) =>
  page.evaluate(
    (store) =>
      new Promise<T[]>((res, rej) => {
        const r = indexedDB.open("rani-heroes");
        r.onsuccess = () => {
          const q = r.result.transaction(store).objectStore(store).getAll();
          q.onsuccess = () => res(q.result as T[]);
          q.onerror = () => rej(q.error);
        };
      }),
    store,
  );

async function ready(page: Page) {
  await page.goto("/?nosw&allgames");
  await expect(page.getByTestId("game-root")).toHaveAttribute("data-ready", "true");
}

test("the gate needs a 3 s press and the right product", async ({ page }) => {
  await ready(page);
  await holdGear(page, 800);
  await expect(page.getByTestId("gate")).toHaveCount(0);
  await holdGear(page, 3300);
  await expect(page.getByTestId("gate")).toBeVisible();
  await answerGate(page, false);
  await expect(page.getByTestId("parent")).toHaveCount(0);
  await expect(page.getByTestId("gate")).toBeVisible();
  await answerGate(page);
  await expect(page.getByTestId("parent")).toBeVisible();
  await page.getByTestId("parent-close").click();
  await expect(page.getByTestId("parent")).toHaveCount(0);
  await expect(page.getByTestId("start")).toBeVisible();
});

test("settings: mute, closed world and grants are saved", async ({ page }) => {
  await ready(page);
  await openParent(page);
  await page.getByTestId("tab-settings").click();
  await page.getByTestId("toggle-muted").click();
  await expect(page.getByTestId("toggle-muted")).toBeChecked();
  await page.getByTestId("world-english").click();
  await page.getByTestId("grant-coins").click();
  await expect(page.getByTestId("game-root")).toHaveAttribute("data-coins", "10");
  await page.getByTestId("parent-close").click();

  await page.reload();
  await expect(page.getByTestId("game-root")).toHaveAttribute("data-coins", "10");
  await openParent(page);
  await page.getByTestId("tab-settings").click();
  await expect(page.getByTestId("toggle-muted")).toBeChecked();
  // Unmute again: with the voice off the intro runs through on its own.
  await page.getByTestId("toggle-muted").click();
  await expect(page.getByTestId("toggle-muted")).not.toBeChecked();
  await page.getByTestId("parent-close").click();
  await openCity(page, { reload: true });
  await expect(page.getByTestId("place-english")).toHaveCount(0);
  await expect(page.getByTestId("place-letters")).toBeVisible();
});

test("'Rani asked to play' is saved as an event and counted", async ({ page }) => {
  await ready(page);
  await openParent(page);
  await page.getByTestId("asked-to-play").click();
  await page.getByTestId("asked-to-play").click();
  await expect(page.getByTestId("kpi-asked")).toContainText("2");
  const events = await idb<{ type: string; props: object }>(page, "events");
  const asked = events.filter((e) => e.type === "parent_asked_to_play");
  expect(asked).toHaveLength(2);
  expect(asked[0].props).toEqual({});
});

test("metrics match a hand count of seeded data", async ({ page }) => {
  await ready(page);
  await page.evaluate(
    () =>
      new Promise<void>((res, rej) => {
        const d = new Date();
        const p = (n: number) => String(n).padStart(2, "0");
        const day = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
        const r = indexedDB.open("rani-heroes");
        r.onsuccess = () => {
          const tx = r.result.transaction(["results", "events"], "readwrite");
          const base = { ts: Date.now(), day, mission_id: "m", world: "numbers", game: "add", item: "3", skill: "recog", wrong: 0, level: 1, unaided: false };
          [true, true, true, false].forEach((ft, i) => tx.objectStore("results").put({ ...base, id: `r${i}`, first_try: ft }));
          tx.objectStore("events").put({ id: "e1", type: "session_started", ts: Date.now(), props: { session_id: "s", hero_id: "sufa" } });
          tx.objectStore("events").put({ id: "e2", type: "session_ended", ts: Date.now(), props: { session_id: "s", duration_s: 960, missions: 4, reason: "soft_limit" } });
          tx.oncomplete = () => res();
          tx.onerror = () => rej(tx.error);
        };
      }),
  );
  await openParent(page);
  await expect(page.getByTestId("kpi-add-value")).toHaveText("75%");
  await expect(page.getByTestId("kpi-days-value")).toHaveText("1");
  await expect(page.getByTestId("kpi-median-value")).toHaveText("16");
  await expect(page.getByTestId("kpi-letters-value")).toHaveText("0/22");
});

test("export → delete everything → import brings the same data back", async ({ page }) => {
  await openCity(page);
  await enter(page.getByTestId("place-numbers"));
  await enter(page.getByTestId("game-count"));
  await playMission(page);
  await page.getByTestId("continue").dblclick();
  const results = await idb<{ id: string }>(page, "results");
  expect(results.length).toBeGreaterThan(0);
  const coins = await page.getByTestId("game-root").getAttribute("data-coins");

  await page.reload();
  await expect(page.getByTestId("game-root")).toHaveAttribute("data-ready", "true");
  await expect(page.getByTestId("game-root")).toHaveAttribute("data-coins", coins!);
  await openParent(page);
  await expect(page.getByTestId("backup-reminder")).toBeVisible();
  await page.getByTestId("tab-data").click();
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByTestId("export").click()]);
  const file = await download.path();
  await expect(page.getByTestId("backup-reminder")).toHaveCount(0);

  await page.getByTestId("delete-all").click();
  await page.getByTestId("delete-yes").click();
  await expect(page.getByTestId("game-root")).toHaveAttribute("data-coins", "0");
  expect(await idb(page, "results")).toHaveLength(0);

  await openParent(page);
  await page.getByTestId("tab-data").click();
  // A wrong file changes nothing.
  await page.getByTestId("import-file").setInputFiles({ name: "x.json", mimeType: "application/json", buffer: Buffer.from('{"hello":1}') });
  await expect(page.getByTestId("backup-msg")).toBeVisible();
  await page.getByTestId("import-file").setInputFiles({ name: "b.json", mimeType: "application/json", buffer: readFileSync(file) });
  await page.getByTestId("import-yes").click();
  await expect(page.getByTestId("backup-msg")).toHaveText("הגיבוי שוחזר");
  await expect(page.getByTestId("game-root")).toHaveAttribute("data-coins", coins!);
  const back = await idb<{ id: string }>(page, "results");
  expect(back.map((r) => r.id).sort()).toEqual(results.map((r) => r.id).sort());
});

test("a word the parent adds shows up in the letter's picture board", async ({ page }) => {
  await ready(page);
  await openParent(page);
  await page.getByTestId("tab-words").click();
  await page.getByTestId("word-letter").selectOption("ו");
  await page.getByTestId("word-say").fill("וופל ענק");
  await page.getByTestId("word-emoji").fill("🧸");
  await page.getByTestId("word-add").click();
  await expect(page.getByTestId("word-list")).toContainText("וופל ענק");
  await page.getByTestId("parent-close").click();

  await openCity(page, { reload: true });
  await enter(page.getByTestId("place-letters"));
  await enter(page.getByTestId("game-board"));
  await expect(page.getByTestId("mission")).toContainText("🧸");
});

test("the writing gallery shows week 1 next to a later week", async ({ page }) => {
  await ready(page);
  await page.evaluate(
    () =>
      new Promise<void>((res) => {
        const r = indexedDB.open("rani-heroes");
        r.onsuccess = () => {
          const tx = r.result.transaction("samples", "readwrite");
          const st = [[[50, 15], [50, 85]]];
          tx.objectStore("samples").put({ id: "ו:2026-W50", item: "ו", week: "2026-W50", ts: 1, strokes: st });
          tx.objectStore("samples").put({ id: "ו:2026-W53", item: "ו", week: "2026-W53", ts: 2, strokes: st });
          tx.objectStore("samples").put({ id: "ר:2026-W52", item: "ר", week: "2026-W52", ts: 3, strokes: st });
          tx.oncomplete = () => res();
        };
      }),
  );
  await openParent(page);
  await page.getByTestId("tab-gallery").click();
  await expect(page.getByTestId("gallery-ו").getByTestId("sample")).toHaveCount(2);
  await expect(page.getByTestId("gallery-ר").getByTestId("sample")).toHaveCount(1);
});
