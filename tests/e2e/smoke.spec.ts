import { expect, test } from "@playwright/test";

test("app shell: Hebrew RTL, landscape fullscreen manifest", async ({ page, request }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByLabel("start")).toBeVisible();
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest.orientation).toBe("landscape");
  expect(manifest.display).toBe("fullscreen");
});
