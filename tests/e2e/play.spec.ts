import { expect, test, type Page } from "@playwright/test";

const tap2 = async (page: Page, label: string) => {
  await page.getByLabel(label).click({ force: true });
  await page.getByLabel(label).click({ force: true });
};

test("city → letters world → mission → ברקים → buy in the shop", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("start").click();
  await page.getByLabel("skip").click();
  await expect(page.getByLabel("coins")).toHaveAttribute("data-coins", "0");

  // first tap only speaks; the second enters
  await page.getByLabel("place-letters").click();
  await expect(page.getByLabel("today-letter")).toHaveCount(0);
  await page.getByLabel("place-letters").click();
  const letter = await page.getByLabel("today-letter").getAttribute("data-letter");
  expect(letter).toBe("ו");

  await tap2(page, "game-catch");
  for (let i = 0; i < 5; i++) {
    await page.getByLabel(`bubble-${letter}`).click({ force: true });
    await page.waitForTimeout(1400);
  }
  const reward = page.getByLabel("reward");
  await expect(reward).toHaveAttribute("data-stars", "3");
  await expect(reward).toHaveAttribute("data-coins", "6"); // golden mission: double
  await page.getByLabel("next", { exact: true }).click();
  await page.getByLabel("back").click(); // world → city
  await expect(page.getByLabel("coins")).toHaveAttribute("data-coins", "6");

  // not enough ברקים for the cape (10): nothing is bought
  await tap2(page, "place-shop");
  await page.getByLabel("shop-cape", { exact: true }).click();
  await page.getByLabel("shop-cape", { exact: true }).click();
  await expect(page.getByLabel("shop-cape", { exact: true })).not.toHaveAttribute("data-owned");
  await expect(page.getByLabel("coins")).toHaveAttribute("data-coins", "6");
  await expect(page.getByLabel("shop-cape_star", { exact: true })).toHaveAttribute("data-locked", "true"); // level 2

  // progress survives a reload (saved on the tablet)
  await page.reload();
  await page.getByLabel("start").click();
  await page.getByLabel("skip").click();
  await expect(page.getByLabel("coins")).toHaveAttribute("data-coins", "6");
});

test("back goes one step: mission → world → city", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("start").click();
  await page.getByLabel("skip").click();
  await tap2(page, "place-letters");
  await tap2(page, "game-catch");
  await page.getByLabel("back").click();
  await expect(page.locator("main")).toHaveAttribute("data-screen", "world");
  await page.getByLabel("back").click();
  await expect(page.locator("main")).toHaveAttribute("data-screen", "city");
});

test("hero room: tap the hero, pick an owned hero; locked ones show their level", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("start").click();
  await page.getByLabel("skip").click();
  await page.getByLabel("hero").click();
  await expect(page.getByLabel("pick-sufa")).toHaveAttribute("data-owned", "true");
  await expect(page.getByLabel("pick-nitzotz").getByLabel("level-2")).toBeVisible();
  await page.getByLabel("pick-sufa").click();
  await expect(page.getByLabel("hero-picker")).toHaveCount(0);
});

test("writing: a finger does not draw; the pen does", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("start").click();
  await page.getByLabel("skip").click();
  await tap2(page, "place-letters");
  await tap2(page, "game-write");
  const pad = page.getByLabel("writing-pad");
  const b = (await pad.boundingBox())!;
  const ink = () => pad.evaluate((c: HTMLCanvasElement) => {
    const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i]) n++;
    return n;
  });
  await page.touchscreen.tap(b.x + b.width * 0.52, b.y + b.height * 0.5);
  expect(await ink()).toBe(0);
  await page.mouse.move(b.x + b.width * 0.52, b.y + b.height * 0.2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width * 0.52, b.y + b.height * 0.8, { steps: 10 });
  await page.mouse.up();
  expect(await ink()).toBeGreaterThan(0);
});

test("level quiz: pick a practiced letter, play 8 stages, pass → ✓ on the letter", async ({ page }) => {
  test.setTimeout(120_000);
  const shot = async (name: string) => { if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/quiz-${name}.png` }); };
  await page.goto("/");
  await page.getByLabel("start").click();
  await page.getByLabel("skip").click();
  await tap2(page, "place-letters");

  // Before any practice every letter is locked.
  await tap2(page, "game-quiz");
  await expect(page.getByLabel("quiz-letter-ו")).toHaveAttribute("data-locked", "true");
  await page.getByLabel("back").click();

  // One mission with ו makes it "practicing", so it opens in the quiz.
  await tap2(page, "game-catch");
  for (let i = 0; i < 5; i++) { await page.getByLabel("bubble-ו").click({ force: true }); await page.waitForTimeout(1400); }
  await page.getByLabel("next", { exact: true }).click();
  await tap2(page, "game-quiz");
  await expect(page.getByLabel("quiz-letter-ר")).toHaveAttribute("data-locked", "true");
  await shot("1-pick");
  await tap2(page, "quiz-letter-ו");

  const start = async (stage: string) => {
    await expect(page.getByLabel("quiz", { exact: true })).toHaveAttribute("data-stage", stage);
    await shot(`stage-${stage}-card`);
    await page.getByLabel("start-stage").click();
  };
  for (const stage of ["name", "sound", "picToLetter"]) {
    await start(stage);
    for (let i = 0; i < 3; i++) {
      if (i === 0) await shot(`stage-${stage}`);
      await page.getByLabel("choice-ו").click();
      await page.waitForTimeout(1600);
    }
  }
  await start("letterToPic");
  for (let i = 0; i < 3; i++) { if (i === 0) await shot("stage-letterToPic"); await expect(page.getByLabel("picture-game")).toHaveAttribute("data-round", String(i), { timeout: 10_000 }); await page.getByLabel("pic-ו").click(); }
  await expect(page.getByLabel("picture-game")).toHaveCount(0, { timeout: 10_000 });
  await start("bubbles");
  for (let i = 0; i < 3; i++) { await page.getByLabel("bubble-ו").click({ force: true }); await page.waitForTimeout(1400); }
  await start("findAll");
  await shot("stage-findAll");
  // one wrong tap is still a pass
  await page.locator('[aria-label^="cell-"]:not([aria-label="cell-ו"])').first().click();
  for (let i = 0; i < 4; i++) await page.getByLabel("cell-ו").nth(i).click();
  await page.waitForTimeout(1700);
  await start("connect");
  await shot("stage-connect");
  const centerOf = async (loc: ReturnType<Page["locator"]>) => { const r = (await loc.boundingBox())!; return [r.x + r.width / 2, r.y + r.height / 2] as const; };
  const drawLine = async (from: ReturnType<Page["locator"]>, to: ReturnType<Page["locator"]>) => {
    await page.mouse.move(...(await centerOf(from)));
    await page.mouse.down();
    await page.mouse.move(...(await centerOf(to)), { steps: 12 });
    await page.mouse.up();
  };
  const theLetter = page.getByLabel("connect-letter");
  // one wrong line is still a pass
  await drawLine(theLetter, page.locator('[aria-label^="connect-pic-"]:not([aria-label="connect-pic-ו"])').first());
  await expect(page.locator("[data-linked]")).toHaveCount(0);
  // a line drawn from the picture to the letter counts too
  await drawLine(page.getByLabel("connect-pic-ו").nth(0), theLetter);
  await drawLine(theLetter, page.getByLabel("connect-pic-ו").nth(1));
  await expect(page.locator("[data-linked]")).toHaveCount(2);
  await shot("stage-connect-lines");
  await drawLine(theLetter, page.getByLabel("connect-pic-ו").nth(2));
  await page.waitForTimeout(2200);
  await start("write");
  const pad = page.getByLabel("writing-pad");
  await expect(page.locator("[data-stage=blank]")).toHaveCount(1);
  const b = (await pad.boundingBox())!;
  const at = (x: number, y: number) => [b.x + (b.width * x) / 100, b.y + (b.height * y) / 100] as const;
  // smaller than the hidden template and off to the side: still the right shape
  await page.mouse.move(...at(20, 40));
  await page.mouse.down();
  await page.mouse.move(...at(25, 40), { steps: 6 });
  await page.mouse.move(...at(25, 75), { steps: 20 });
  await page.mouse.up();
  await shot("stage-write");

  const reward = page.getByLabel("reward");
  await expect(reward).toBeVisible({ timeout: 10_000 });
  await expect(page.getByLabel("quiz-sticker")).toBeVisible();
  await expect(reward).toHaveAttribute("data-coins", "6");
  await shot("reward");
  await page.getByLabel("next", { exact: true }).click();
  await expect(page.getByLabel("quiz-letter-ו").locator("[data-passed]")).toBeVisible();
  await shot("pick-passed");
});

test("shop: hero level, heroes apart, category tabs from open to locked; one item per category", async ({ page }) => {
  const shot = async (name: string) => { if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/shop-${name}.png` }); };
  await page.goto("/");
  // A hero at level 3 with ברקים to spend (saved state on the tablet).
  await page.evaluate(() => new Promise<void>((resolve) => {
    const req = indexedDB.open("rani-heroes", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("kv");
    req.onsuccess = () => {
      const tx = req.result.transaction("kv", "readwrite");
      tx.objectStore("kv").put({ coins: 100, heroes: { sufa: { stars: 130 } } }, "state");
      tx.oncomplete = () => resolve();
    };
  }));
  await page.reload();
  await page.getByLabel("start").click();
  await page.getByLabel("skip").click();
  await tap2(page, "place-shop");
  await expect(page.getByLabel("hero-level")).toHaveAttribute("data-level", "3");
  await expect(page.getByLabel("shop-heroes", { exact: true }).getByLabel("shop-hero:sufa", { exact: true })).toBeVisible();
  await expect(page.getByLabel("shop-items", { exact: true }).locator("[aria-label^=shop-hero]")).toHaveCount(0);
  await expect(page.getByLabel("shop-tab-cape")).toHaveAttribute("data-active", "true");
  await expect(page.getByLabel("shop-items", { exact: true }).locator("button")).toHaveCount(10);
  await shot("capes");
  // level 3: open up to cape_bolt, locked from cape_flame (level 5)
  await expect(page.getByLabel("shop-cape_bolt", { exact: true })).not.toHaveAttribute("data-locked");
  await expect(page.getByLabel("shop-cape_flame", { exact: true })).toHaveAttribute("data-locked", "true");
  await expect(page.getByLabel("shop-cape_flame", { exact: true }).getByLabel("level-5")).toBeVisible();

  await page.getByLabel("shop-cape", { exact: true }).click();
  await page.getByLabel("shop-cape", { exact: true }).click();
  await expect(page.getByLabel("shop-cape", { exact: true })).toHaveAttribute("data-worn", "true");
  await page.getByLabel("shop-cape_blue", { exact: true }).click();
  await page.getByLabel("shop-cape_blue", { exact: true }).click();
  await expect(page.getByLabel("shop-cape_blue", { exact: true })).toHaveAttribute("data-worn", "true");
  await expect(page.getByLabel("shop-cape", { exact: true })).not.toHaveAttribute("data-worn");
  await expect(page.getByLabel("coins")).toHaveAttribute("data-coins", "80");

  for (const tab of ["face", "shoes", "hat", "power"]) {
    await page.getByLabel(`shop-tab-${tab}`).click();
    await expect(page.getByLabel(`shop-tab-${tab}`)).toHaveAttribute("data-active", "true");
    await expect(page.getByLabel("shop-items", { exact: true }).locator("button")).toHaveCount(10);
    await shot(tab);
  }
  await page.getByLabel("shop-power_bubbles", { exact: true }).click();
  await page.getByLabel("shop-power_bubbles", { exact: true }).click();
  await expect(page.getByLabel("shop-power_bubbles", { exact: true })).toHaveAttribute("data-worn", "true");
  await shot("bought");
});
