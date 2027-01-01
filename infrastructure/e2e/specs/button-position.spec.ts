import type { Locator } from "@playwright/test";
import { expect, test } from "./e2eTest";
import AskPanelPage from "./pages/AskPanelPage";
import FileViewPage from "./pages/FileViewPage";
import PullRequestFilesPage from "./pages/PullRequestFilesPage";
import SettingsPopupPage from "./pages/SettingsPopupPage";
import SignInPage from "./pages/SignInPage";

// The Ask button sits directly left of Forgejo's "+" comment button, which only signed-in users get,
// on a file view directly left of the code, or at the right end of the line when that is ticked in the settings.
const LINE = 3;
const MAX_GAP = 6;

async function box(locator: Locator): Promise<{ x: number; y: number; width: number; height: number }> {
  const bounds = await locator.boundingBox();
  if (bounds === null) {
    throw new Error("The button has no box");
  }

  return bounds;
}

for (const style of ["split", "unified"] as const) {
  test.describe(`the Ask button next to "+" in ${style} view`, function () {
    test.beforeEach(async function ({ page, run, pullRequest }) {
      const signIn = new SignInPage(page, run);
      const files = new PullRequestFilesPage(page, run, pullRequest);
      await signIn.signIn();
      await files.open(style);
    });

    test("is directly left of it, without overlapping", async function ({ page, run, pullRequest }) {
      const files = new PullRequestFilesPage(page, run, pullRequest);

      const ask = await box(files.lineButton(LINE));
      const plus = await box(files.commentButton(LINE));

      const gap = plus.x - (ask.x + ask.width);
      expect(gap).toBeGreaterThanOrEqual(0);
      expect(gap).toBeLessThanOrEqual(MAX_GAP);
    });

    test("is on the same line as it", async function ({ page, run, pullRequest }) {
      const files = new PullRequestFilesPage(page, run, pullRequest);

      const ask = await box(files.lineButton(LINE));
      const plus = await box(files.commentButton(LINE));

      const offset = ask.y + ask.height / 2 - (plus.y + plus.height / 2);
      expect(Math.abs(offset)).toBeLessThanOrEqual(3);
    });

    test("opens the panel when clicked", async function ({ page, run, pullRequest }) {
      const files = new PullRequestFilesPage(page, run, pullRequest);
      const panel = new AskPanelPage(page);

      await files.lineButton(LINE).click();

      await expect(panel.root).toBeVisible();
    });
  });

  test(`the settings move the Ask button to the end of the line in ${style} view`, async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);
    const popup = new SettingsPopupPage(page);
    await files.open(style);
    await popup.open();
    await popup.lineButtonsAtEnd.check();
    await popup.save();

    await files.reload();

    const ask = await box(files.lineButton(LINE));
    const cell = await box(files.codeCell(LINE));
    const distance = cell.x + cell.width - (ask.x + ask.width);
    expect(distance).toBeGreaterThanOrEqual(0);
    expect(distance).toBeLessThanOrEqual(MAX_GAP);
  });
}

test.describe("the Ask button on a file view", function () {
  const FILE = "src/Greeter.ts";

  test.beforeEach(async function ({ page, run, pageCommit }) {
    const file = new FileViewPage(page, run);
    await file.open("branch", pageCommit.branch, FILE);
  });

  test("is directly left of the code", async function ({ page, run }) {
    const file = new FileViewPage(page, run);

    const ask = await box(file.lineButton(LINE));
    const cell = await box(file.codeCell(LINE));

    const distance = cell.x - (ask.x + ask.width);
    expect(Math.abs(distance)).toBeLessThanOrEqual(2);
  });

  test("opens the panel when the pointer reaches it from the code", async function ({ page, run }) {
    const file = new FileViewPage(page, run);
    const panel = new AskPanelPage(page);
    const cell = await box(file.codeCell(LINE));
    const ask = await box(file.lineButton(LINE));
    const y = ask.y + ask.height / 2;

    await page.mouse.move(cell.x + 40, y);
    await page.mouse.move(ask.x + ask.width / 2, y, { steps: 40 });
    await page.mouse.down();
    await page.mouse.up();

    await expect(panel.root).toBeVisible();
  });

  test("leaves the line number clickable", async function ({ page, run }) {
    const file = new FileViewPage(page, run);

    await file.lineNumber(LINE).click();

    await expect(page).toHaveURL(new RegExp(`#L${LINE}$`));
  });

  test("moves to the end of the line with the settings", async function ({ page, run }) {
    const file = new FileViewPage(page, run);
    const popup = new SettingsPopupPage(page);
    await popup.open();
    await popup.lineButtonsAtEnd.check();
    await popup.save();

    await file.reload();

    const ask = await box(file.lineButton(LINE));
    const cell = await box(file.codeCell(LINE));
    const distance = cell.x + cell.width - (ask.x + ask.width);
    expect(distance).toBeGreaterThanOrEqual(0);
    expect(distance).toBeLessThanOrEqual(MAX_GAP);
  });
});
