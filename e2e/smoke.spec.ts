import { expect, test } from "@playwright/test";

test("app shell loads in landscape, RTL", async ({ page }) => {
  await page.goto("/?nosw");
  await expect(page.getByTestId("game-root")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
});
