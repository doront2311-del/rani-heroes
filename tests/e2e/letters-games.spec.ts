import { expect, test, type Locator, type Page } from "@playwright/test";

// The app must not report errors while playing (e.g. endless rendering).
const errors: string[] = [];
test.beforeEach(({ page }) => {
  errors.length = 0;
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(e.message));
});
test.afterEach(() => { expect(errors).toEqual([]); });

const shot = async (page: Page, name: string) => { if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` }); };
const tap2 = async (page: Page, label: string) => {
  await page.getByLabel(label).click({ force: true });
  await page.getByLabel(label).click({ force: true });
};
async function openGame(page: Page, game: string, level = 1, letter?: string) {
  await page.goto("/");
  await page.evaluate(([game, level, letter]) => new Promise<void>((resolve) => {
    const req = indexedDB.open("rani-heroes", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("kv");
    req.onsuccess = () => {
      const tx = req.result.transaction("kv", "readwrite");
      const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(new Date());
      tx.objectStore("kv").put({ difficulty: { [game as string]: { level, good: 0, hard: 0 } }, ...(letter ? { golden: { letters: { day, item: letter, done: false } } } : {}) }, "state");
      tx.oncomplete = () => resolve();
    };
  }), [game, level, letter] as const);
  await page.reload();
  await page.getByLabel("start").click();
  await page.getByLabel("skip").click();
  await tap2(page, "place-letters");
  await shot(page, "world");
  await tap2(page, `game-${game}`);
}
const mid = async (l: Locator) => { const r = (await l.boundingBox())!; return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
async function dragTo(page: Page, from: Locator, to: { x: number; y: number }) {
  const a = await mid(from);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 8 });
  await page.mouse.up();
}

for (const [level, letter] of [[1, "ו"], [3, "ש"]] as const) test(`puzzle, level ${level}, ${letter}: build the letter 4 times`, async ({ page }) => {
  test.setTimeout(60_000);
  await openGame(page, "puzzle", level, letter);
  const board = page.getByLabel("puzzle-board");
  for (let n = 0; n < 4; n++) {
    await expect(page.getByLabel("puzzle", { exact: true })).toHaveAttribute("data-round", String(n), { timeout: 10_000 });
    if (n === 0) {
      await shot(page, `puzzle-${level}`);
      // a tap and a drop far away change nothing
      await page.getByLabel("piece", { exact: true }).first().click();
      await dragTo(page, page.getByLabel("piece", { exact: true }).first(), { x: 640, y: 790 });
      await expect(board.locator("[data-placed]")).toHaveCount(0);
      await page.waitForTimeout(400);
    }
    if (n === 1 && level === 3) {
      // a piece of another letter does not fit anywhere
      for (let m = 0; m < 2; m++) { await dragTo(page, page.getByLabel("piece-extra").first(), await mid(board.locator("g[aria-label=slot]").first())); await page.waitForTimeout(400); }
      await expect(board.locator("[data-placed]")).toHaveCount(0);
      await shot(page, `puzzle-${level}-hint`);
    }
    const count = await page.getByLabel("piece", { exact: true }).count();
    for (let s = 0; s < count; s++) {
      const slot = board.locator("g[aria-label=slot]").first();
      const to = await mid(slot);
      // the first empty slot: find a piece that takes it
      const pieces = page.locator('[aria-label="piece"]:not(.invisible)');
      const before = await board.locator("[data-placed]").count();
      const order = (await pieces.evaluateAll((els) => els.map((e, i) => [Number(e.getAttribute("data-slot")), i]))).sort((a, b) => a[0] - b[0]);
      await dragTo(page, pieces.nth(order[0][1]), to);
      await expect(board.locator("[data-placed]")).toHaveCount(before + 1);
      if (n === 0 && s === 0) await shot(page, `puzzle-${level}-part`);
    }
    if (n === 0) { await page.waitForTimeout(600); await shot(page, `puzzle-${level}-done`); }
  }
  await expect(page.getByLabel("reward")).toHaveAttribute("data-stars", level === 1 ? "3" : "2", { timeout: 10_000 });
});

for (const level of [1, 3]) test(`drag, level ${level}: picture to its letter, one mistake`, async ({ page }) => {
  test.setTimeout(60_000);
  await openGame(page, "drag", level);
  const game = page.getByLabel("drag", { exact: true });
  for (let n = 0; n < 5; n++) {
    await expect(game).toHaveAttribute("data-round", String(n), { timeout: 10_000 });
    const ch = await game.getAttribute("data-answer");
    if (n === 0) {
      await shot(page, `drag-${level}`);
      const wrong = page.locator(`[data-basket]:not([data-basket="${ch}"])`).first();
      await wrong.click(); // a tap on a letter only says it
      for (let m = 0; m < 2; m++) { await dragTo(page, page.getByLabel("drag-picture"), await mid(wrong)); await page.waitForTimeout(600); }
      await expect(game).toHaveAttribute("data-round", "0");
      await shot(page, `drag-${level}-hint`);
    }
    await dragTo(page, page.getByLabel("drag-picture"), await mid(page.getByLabel(`basket-${ch}`)));
    if (n === 0) { await page.waitForTimeout(600); await shot(page, `drag-${level}-right`); }
  }
  await expect(page.getByLabel("reward")).toHaveAttribute("data-stars", "2", { timeout: 10_000 }); // 4 of 5 on the first try
});

test("sound board: hear every picture, then find 3", async ({ page }) => {
  test.setTimeout(90_000);
  await openGame(page, "sounds");
  const game = page.getByLabel("sounds", { exact: true });
  await shot(page, "sounds");
  await expect(page.locator("[aria-label^=sound-]")).toHaveCount(6);
  for (let i = 0; i < 6; i++) await page.locator("[aria-label^=sound-]").nth(i).click();
  for (let f = 0; f < 3; f++) {
    await expect(game).toHaveAttribute("data-find", String(f), { timeout: 10_000 });
    const t = await game.getAttribute("data-target");
    if (f === 0) {
      const wrong = page.locator(`[aria-label^=sound-]:not([aria-label="sound-${t}"])`).first();
      await wrong.click();
      await wrong.click();
      await page.waitForTimeout(700);
      await shot(page, "sounds-hint");
    }
    await page.getByLabel(`sound-${t}`, { exact: true }).click();
  }
  await expect(page.getByLabel("reward")).toHaveAttribute("data-stars", "1", { timeout: 10_000 });
});

test("back right after the last answer stays in the world, without a reward", async ({ page }) => {
  await openGame(page, "drag");
  const game = page.getByLabel("drag", { exact: true });
  for (let n = 0; n < 5; n++) {
    await expect(game).toHaveAttribute("data-round", String(n), { timeout: 10_000 });
    await dragTo(page, page.getByLabel("drag-picture"), await mid(page.getByLabel(`basket-${await game.getAttribute("data-answer")}`)));
  }
  await page.getByLabel("back").click();
  await page.waitForTimeout(3000);
  await expect(page.locator("main")).toHaveAttribute("data-screen", "world");
});
