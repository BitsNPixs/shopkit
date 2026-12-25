// Browser tests for behaviour that only a real rendering engine can check:
// cascade resolution of the theme tokens, RTL geometry, top-layer dialogs.
// They load dist/shopkit.css straight into blank pages, so no server is needed.
// Run `npm run build` first (the `test:browser` script does).
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/browser",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } },
  projects: [{ name: "chromium" }],
});
