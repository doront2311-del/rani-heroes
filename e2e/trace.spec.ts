import { expect, test } from "@playwright/test";
import { LETTERS, LETTER_ORDER } from "../config/letters";
import { drawOnBoard, enter, inkAmount, openCity } from "./helpers";

test.setTimeout(120_000);

test("write today's letter with the pen: 4 rounds, last one blank", async ({ page }) => {
  await openCity(page);
  await enter(page.getByTestId("place-letters"));
  await enter(page.getByTestId("game-trace"));
  const board = page.getByTestId("trace-board");
  await expect(board).toHaveAttribute("data-stage", "dots");
  await expect(page.getByTestId("corner-pic")).toBeVisible();

  // A palm/finger touch leaves no mark.
  const strokes = LETTERS[LETTER_ORDER[0]].strokes;
  await drawOnBoard(page, strokes, "touch");
  expect(await inkAmount(page)).toBe(0);

  // A scribble in the corner is a gentle "try again": still round 1.
  await drawOnBoard(page, [[[5, 5], [12, 8], [6, 12]]]);
  await page.waitForTimeout(1500);
  await expect(page.getByTestId("progress").locator("span").first()).toHaveClass(/bg-sky-300/);

  const stages: string[] = [];
  for (let round = 0; round < 4; round++) {
    await expect(page.getByTestId("trace-board")).toBeVisible();
    stages.push((await page.getByTestId("trace-board").getAttribute("data-stage"))!);
    await drawOnBoard(page, strokes);
    expect(await inkAmount(page)).toBeGreaterThan(0);
    if (round < 3) await expect(page.getByTestId("progress").locator("span").nth(round + 1)).toHaveClass(/bg-sky-300/, { timeout: 20_000 });
  }
  await expect(page.getByTestId("reward")).toBeVisible({ timeout: 20_000 });
  // first round got a hint-free retry, so stage 0 stays "dots"; the last round is free writing
  expect(stages[3]).toBe("blank");

  // The free-writing round is kept for the parent's writing gallery (S20): one sample per letter per week.
  const samples = await page.evaluate(
    () =>
      new Promise<{ id: string; item: string; strokes: number[][][] }[]>((res) => {
        const r = indexedDB.open("rani-heroes");
        r.onsuccess = () => {
          const q = r.result.transaction("samples").objectStore("samples").getAll();
          q.onsuccess = () => res(q.result);
        };
      }),
  );
  expect(samples).toHaveLength(1);
  expect(samples[0].item).toBe(LETTER_ORDER[0]);
  expect(samples[0].id).toMatch(new RegExp(`^${LETTER_ORDER[0]}:\\d{4}-W\\d{2}$`));
  expect(samples[0].strokes.length).toBeGreaterThan(0);
});
