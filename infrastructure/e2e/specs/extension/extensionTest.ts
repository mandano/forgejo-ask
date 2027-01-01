import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { chromium } from "@playwright/test";
import { test as base } from "../e2eTest";
import ExtensionOptionsPage from "../pages/ExtensionOptionsPage";
import ExtensionSettingsPopupPage from "../pages/ExtensionSettingsPopupPage";
import ExtensionToolbarMenuPage from "../pages/ExtensionToolbarMenuPage";

type ExtensionFixtures = {
  /** `chrome-extension://<id>`, where the extension's own pages are. */
  extensionOrigin: string;
  /** The page behind "Manage sites", in a tab of its own. */
  options: ExtensionOptionsPage;
  /** The toolbar button's menu, aimed at `page`. */
  menu: ExtensionToolbarMenuPage;
  /** The settings popup in `page`. */
  settings: ExtensionSettingsPopupPage;
};

/**
 * `test` for the Chrome extension's specs: `page` belongs to a fresh Chromium profile with the built
 * extension and nothing set up, and no userscript is injected.
 */
export const test = base.extend<ExtensionFixtures>({
  // Replaces the userscript's injection; it stays an automatic fixture.
  // eslint-disable-next-line no-empty-pattern
  userscript: async function ({}, use) {
    await use(undefined);
  },
  context: async function ({ run, deviceScaleFactor, viewport }, use) {
    const profile = fs.mkdtempSync(path.join(os.tmpdir(), "forgejo-ask-e2e-profile-"));
    // The full Chromium in its headless mode; the headless shell can't load extensions.
    const context = await chromium.launchPersistentContext(profile, {
      channel: "chromium",
      deviceScaleFactor,
      viewport,
      args: [`--disable-extensions-except=${run.chromeExtensionPath}`, `--load-extension=${run.chromeExtensionPath}`],
    });
    await use(context);
    await context.close();
    fs.rmSync(profile, { recursive: true, force: true });
  },
  extensionOrigin: async function ({ context }, use) {
    const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent("serviceworker"));
    const { protocol, host } = new URL(worker.url());
    await use(`${protocol}//${host}`);
  },
  options: async function ({ context, extensionOrigin }, use) {
    const tab = await context.newPage();
    await use(new ExtensionOptionsPage(tab, extensionOrigin));
  },
  menu: async function ({ context, page, extensionOrigin }, use) {
    const tab = await context.newPage();
    await use(new ExtensionToolbarMenuPage(tab, page, extensionOrigin));
  },
  settings: async function ({ page, menu }, use) {
    await use(new ExtensionSettingsPopupPage(page, menu));
  },
});

export { expect } from "@playwright/test";
