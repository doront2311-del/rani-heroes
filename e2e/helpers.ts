import { expect, type Locator, type Page } from "@playwright/test";

/** Two taps: the first speaks, the second enters (SPEC S1). */
export async function enter(target: Locator) {
  await target.click();
  await expect(target).toHaveAttribute("data-armed", "true");
  await target.click();
}

export async function openCity(page: Page) {
  await page.goto("/?nosw");
  await page.getByTestId("start").click();
  const intro = page.getByTestId("intro");
  await intro.click(); // skip hello
  await expect(intro).toHaveAttribute("data-step", "grip");
  await intro.click(); // skip grip
  await expect(page.getByTestId("city")).toBeVisible();
}

/** Answer every item of the current mission; the first item gets one wrong answer first. */
export async function playMission(page: Page) {
  const progress = page.getByTestId("progress").locator("span");
  const total = await progress.count();
  for (let i = 0; i < total; i++) {
    const choices = page.getByTestId("choice");
    await expect(choices.first()).toBeEnabled();
    if (i === 0) await page.locator('[data-testid="choice"][data-correct="false"]').first().click();
    await page.locator('[data-testid="choice"][data-correct="true"]').dblclick(); // double tap counts once
    if (i + 1 < total) await expect(progress.nth(i + 1)).toHaveClass(/bg-sky-300/, { timeout: 15_000 });
  }
  await expect(page.getByTestId("reward")).toBeVisible({ timeout: 15_000 });
}
