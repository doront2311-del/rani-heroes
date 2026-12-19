import { defineConfig, devices } from "@playwright/test";

// e2e runs against the static production build in out/ (run `pnpm build` first).
export default defineConfig({
  testDir: "e2e",
  timeout: 30_000,
  use: {
    baseURL: "http://localhost:3100",
    ...devices["Galaxy Tab S4 landscape"],
    trace: "off",
  },
  webServer: {
    command: "node scripts/serve.mjs",
    url: "http://localhost:3100",
    reuseExistingServer: true,
  },
});
