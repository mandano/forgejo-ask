import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

// Takes the screenshots of docs/index.html and the Readme, with the browser tests' harness. Run it in the e2e image:
//   npm run in-e2e-container -- npm run showcase:screenshots
// It is no test suite: it overwrites the files in docs/images/, and CI doesn't run it.
const REPOSITORY_ROOT = path.join(import.meta.dirname, "..", "..");

export default defineConfig({
  testDir: path.join(import.meta.dirname, "showcase"),
  testMatch: "**/*.shots.ts",
  globalSetup: path.join(import.meta.dirname, "src", "run", "globalSetup.ts"),
  workers: 1,
  fullyParallel: false,
  timeout: 120_000,
  reporter: "list",
  outputDir: path.join(REPOSITORY_ROOT, "test-results"),
  projects: [{ name: "showcase", use: { ...devices["Desktop Chrome"], viewport: { width: 1120, height: 1700 }, deviceScaleFactor: 2, colorScheme: "light" } }],
});
