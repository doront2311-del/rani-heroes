import { defineConfig } from "@playwright/test";

const PORT = Number(process.env.PORT ?? 3000);

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true, // every test starts with its own empty browser storage
  workers: 4,
  use: {
    baseURL: process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`,
    // Galaxy Tab S6 in landscape (CSS pixels).
    hasTouch: true,
    viewport: { width: 1280, height: 800 },
  },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : { command: `next dev --port ${PORT}`, port: PORT, reuseExistingServer: true },
});
