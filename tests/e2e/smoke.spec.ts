import { expect, test } from "@playwright/test";

test("home page renders in Hebrew RTL with a landscape manifest", async ({ page, request }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { name: "הגיבורים של רני" })).toBeVisible();
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest.orientation).toBe("landscape");
  expect(manifest.display).toBe("fullscreen");
});
