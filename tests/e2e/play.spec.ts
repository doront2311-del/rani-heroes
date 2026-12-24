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
