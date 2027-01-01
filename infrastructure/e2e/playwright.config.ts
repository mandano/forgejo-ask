import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

// The browser tests. Run them in the e2e image:
//   npm run in-e2e-container -- npm run test:e2e
//   npm run in-e2e-container -- npm run test:e2e -- --project=firefox
// One global setup serves all projects; one worker, since the CI runner has one vCPU.
const REPOSITORY_ROOT = path.join(import.meta.dirname, "..", "..");
// The extension's specs run only in Chromium: Playwright can't load extensions into Firefox.
const EXTENSION_SPECS = "**/specs/extension/**";

export default defineConfig({
  testDir: path.join(import.meta.dirname, "specs"),
  testMatch: "**/*.spec.ts",
  globalSetup: path.join(import.meta.dirname, "src", "run", "globalSetup.ts"),
  workers: 1,
  fullyParallel: false,
  forbidOnly: process.env.CI !== undefined,
  retries: process.env.CI === undefined ? 0 : 1,
  timeout: 60_000,
  reporter: [["list"], ["html", { open: "never", outputFolder: path.join(REPOSITORY_ROOT, "playwright-report") }]],
  outputDir: path.join(REPOSITORY_ROOT, "test-results"),
  use: { trace: "retain-on-failure", screenshot: "only-on-failure" },
  projects: [
    { name: "chromium", testIgnore: EXTENSION_SPECS, use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", testIgnore: EXTENSION_SPECS, use: { ...devices["Desktop Firefox"] } },
    { name: "chrome-extension", testMatch: "extension/**/*.spec.ts", use: { ...devices["Desktop Chrome"] } },
  ],
});
