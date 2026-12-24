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
  await page.getByLabel("next").click();
  await page.getByLabel("back").click(); // world → city
  await expect(page.getByLabel("coins")).toHaveAttribute("data-coins", "6");

  // not enough ברקים for the cape (10): nothing is bought
  await tap2(page, "place-shop");
  await page.getByLabel("shop-cape").click();
  await page.getByLabel("shop-cape").click();
  await expect(page.getByLabel("shop-cape")).not.toHaveAttribute("data-owned");
  await expect(page.getByLabel("coins")).toHaveAttribute("data-coins", "6");
  await expect(page.getByLabel("shop-wings")).toHaveAttribute("data-locked", "true");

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
  await page.getByLabel("next").click();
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
  for (let i = 0; i < 3; i++) { if (i === 0) await shot("stage-letterToPic"); await page.getByLabel("pic-ו").click(); await page.waitForTimeout(2300); }
  await start("bubbles");
  for (let i = 0; i < 3; i++) { await page.getByLabel("bubble-ו").click({ force: true }); await page.waitForTimeout(1400); }
  await start("findAll");
  await shot("stage-findAll");
  // one wrong tap is still a pass
  await page.locator('[aria-label^="cell-"]:not([aria-label="cell-ו"])').first().click();
  for (let i = 0; i < 4; i++) await page.getByLabel("cell-ו").nth(i).click();
  await page.waitForTimeout(1700);
  await start("memory");
  await shot("stage-memory");
  const letters = await page.locator('[aria-label^="card-letter-"]').evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")!.slice(12)));
  for (const ch of letters) {
    await page.getByLabel(`card-letter-${ch}`).click();
    await page.getByLabel(`card-pic-${ch}`).click();
    await page.waitForTimeout(900);
  }
  await page.waitForTimeout(1800);
  await start("write");
  const pad = page.getByLabel("writing-pad");
  await expect(page.locator("[data-stage=blank]")).toHaveCount(1);
  const b = (await pad.boundingBox())!;
  const at = (x: number, y: number) => [b.x + (b.width * x) / 100, b.y + (b.height * y) / 100] as const;
  await page.mouse.move(...at(42, 15));
  await page.mouse.down();
  await page.mouse.move(...at(52, 15), { steps: 8 });
  await page.mouse.move(...at(52, 85), { steps: 30 });
  await page.mouse.up();
  await shot("stage-write");

  const reward = page.getByLabel("reward");
  await expect(reward).toBeVisible({ timeout: 10_000 });
  await expect(page.getByLabel("quiz-sticker")).toBeVisible();
  await expect(reward).toHaveAttribute("data-coins", "6");
  await shot("reward");
  await page.getByLabel("next").click();
  await expect(page.getByLabel("quiz-letter-ו").locator("[data-passed]")).toBeVisible();
  await shot("pick-passed");
});
