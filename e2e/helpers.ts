import { expect, type Locator, type Page } from "@playwright/test";

/** Two taps: the first speaks, the second enters (SPEC S1). */
export async function enter(target: Locator) {
  await target.click();
  await expect(target).toHaveAttribute("data-armed", "true");
  await target.click();
}

export async function openCity(page: Page, { reload = false } = {}) {
  if (reload) await page.reload();
  else await page.goto("/?nosw&allgames");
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
    // dispatchEvent: catch runners may be off screen mid-run
    if (i === 0) await page.locator('[data-testid="choice"][data-correct="false"]').first().dispatchEvent("click");
    const right = page.locator('[data-testid="choice"][data-correct="true"]');
    await right.evaluate((el) => {
      (el as HTMLElement).click();
      (el as HTMLElement).click(); // double tap counts once
    });
    if (i + 1 < total) await expect(progress.nth(i + 1)).toHaveClass(/bg-sky-300/, { timeout: 15_000 });
  }
  await expect(page.getByTestId("reward")).toBeVisible({ timeout: 15_000 });
}

type Pt = readonly [number, number];

/** Draw strokes (100x100 box units) on the trace canvas with synthetic pointer events of a given type. */
export async function drawOnBoard(page: Page, strokes: readonly (readonly Pt[])[], pointerType: "pen" | "touch" = "pen") {
  await page.getByTestId("trace-canvas").evaluate(
    (el, { strokes, pointerType }) => {
      const r = el.getBoundingClientRect();
      const at = (p: Pt) => ({ clientX: r.left + (p[0] / 100) * r.width, clientY: r.top + (p[1] / 100) * r.height });
      const fire = (type: string, p: Pt) =>
        el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 7, pointerType, isPrimary: true, ...at(p) }));
      for (const s of strokes) {
        fire("pointerdown", s[0]);
        for (let i = 1; i < s.length; i++) {
          const [a, b] = [s[i - 1], s[i]];
          for (let t = 1; t <= 10; t++) fire("pointermove", [a[0] + ((b[0] - a[0]) * t) / 10, a[1] + ((b[1] - a[1]) * t) / 10]);
        }
        fire("pointerup", s[s.length - 1]);
      }
    },
    { strokes, pointerType },
  );
}

/** Sum of ink alpha on the canvas (0 = nothing drawn). */
export async function inkAmount(page: Page): Promise<number> {
  return page.getByTestId("trace-canvas").evaluate((el) => {
    const c = el as HTMLCanvasElement;
    const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
    let sum = 0;
    for (let i = 3; i < d.length; i += 4) sum += d[i];
    return sum;
  });
}

/** Drag an element's center to another element's center with the mouse (pointer events). */
export async function dragTo(page: Page, from: Locator, to: Locator) {
  const a = (await from.boundingBox())!;
  const b = (await to.boundingBox())!;
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 8 });
  await page.mouse.up();
}

/** Put every puzzle piece back in place by dragging it by minus its offset. */
export async function solvePuzzle(page: Page) {
  const pieces = page.getByTestId("piece");
  const n = await pieces.count();
  for (let i = 0; i < n; i++) {
    const p = pieces.nth(i);
    if ((await p.getAttribute("data-placed")) === "true") continue;
    const dx = Number(await p.getAttribute("data-dx"));
    const dy = Number(await p.getAttribute("data-dy"));
    const scale = await page.getByTestId("puzzle").evaluate((el) => (el as SVGSVGElement).getScreenCTM()!.a);
    const box = (await p.locator("path").nth(1).boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - dx * scale, y - dy * scale, { steps: 8 });
    await page.mouse.up();
    await expect(p).toHaveAttribute("data-placed", "true");
  }
}

/** Open a world and start a game by its id. */
export async function startGame(page: Page, world: string, game: string) {
  await openCity(page);
  await enter(page.getByTestId(`place-${world}`));
  await enter(page.getByTestId(`game-${game}`));
  await expect(page.getByTestId("mission")).toHaveAttribute("data-game", game);
}

/** Open the letters world and start a game by its id. */
export async function startLetterGame(page: Page, game: string) {
  await openCity(page);
  await enter(page.getByTestId("place-letters"));
  await enter(page.getByTestId(`game-${game}`));
  await expect(page.getByTestId("mission")).toHaveAttribute("data-game", game);
}

/** Write a saved state straight into IndexedDB, then reload so the app reads it. */
export async function seedState(page: Page, patch: Record<string, unknown>) {
  await page.goto("/?nosw&allgames");
  await expect(page.getByTestId("game-root")).toHaveAttribute("data-ready", "true");
  await page.evaluate(
    (patch) =>
      new Promise<void>((res, rej) => {
        const r = indexedDB.open("rani-heroes");
        r.onsuccess = () => {
          const tx = r.result.transaction("kv", "readwrite");
          const kv = tx.objectStore("kv");
          const g = kv.get("state");
          g.onsuccess = () => kv.put({ ...(g.result ?? {}), ...patch }, "state");
          tx.oncomplete = () => res();
          tx.onerror = () => rej(tx.error);
        };
      }),
    patch,
  );
}

/** Run the pen along a track (points in the 160x100 track box). */
export async function runTrack(page: Page, pts: readonly (readonly [number, number])[]) {
  await page.getByTestId("track-canvas").evaluate(async (el, pts) => {
    const r = el.getBoundingClientRect();
    const at = (p: readonly [number, number]) => ({ clientX: r.left + (p[0] / 160) * r.width, clientY: r.top + (p[1] / 100) * r.height });
    const fire = (type: string, p: readonly [number, number]) =>
      el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 9, pointerType: "pen", isPrimary: true, ...at(p) }));
    fire("pointerdown", pts[0]);
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]];
      const steps = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3));
      for (let t = 1; t <= steps; t++) {
        fire("pointermove", [a[0] + ((b[0] - a[0]) * t) / steps, a[1] + ((b[1] - a[1]) * t) / steps]);
        await new Promise((res) => setTimeout(res, 8));
      }
    }
    fire("pointerup", pts[pts.length - 1]);
  }, pts);
}
