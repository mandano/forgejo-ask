import type { Locator } from "@playwright/test";
import { expect, test } from "./e2eTest";
import AskPanelPage from "./pages/AskPanelPage";
import PullRequestFilesPage from "./pages/PullRequestFilesPage";

// A panel moved above its line fits into the space there. It grows when scrolling makes more room, and
// keeps the height it gained. Nothing is asked or posted. The question field is pulled taller than the
// panel may get, as a user can do, so the panel always fills its limit.
const FILE = "src/Calendar.ts";
const LINE = 29;
const VIEWPORT = { width: 1280, height: 1000 };
const FULL_HEIGHT = 700;
const NEAR_TOP = 300;
const FURTHER_DOWN = 800;

/** Scrolls the page until the element is this far below the viewport's top. */
async function scrollTo(locator: Locator, top: number): Promise<void> {
  await locator.evaluate(function (element, target) {
    window.scrollBy({ top: element.getBoundingClientRect().top - target, behavior: "instant" });
  }, top);
  await expect.poll(async () => Math.round((await locator.boundingBox())?.y ?? -1)).toBe(top);
}

async function height(locator: Locator): Promise<number> {
  const bounds = await locator.boundingBox();
  if (bounds === null) {
    throw new Error("The element has no box");
  }

  return Math.round(bounds.height);
}

test.describe("a panel moved above a line near the viewport's top", function () {
  test.use({ viewport: VIEWPORT });

  test.beforeEach(async function ({ page, run, largePullRequest }) {
    const files = new PullRequestFilesPage(page, run, largePullRequest);
    const panel = new AskPanelPage(page);
    await files.open("split");
    await files.loadDiffButton(FILE).click();
    await files.fileLineButton(FILE, LINE).click();
    await panel.input.evaluate(function (element) {
      element.setAttribute("style", "height: 900px");
    });
    await scrollTo(files.fileCodeCell(FILE, LINE), NEAR_TOP);
    await panel.moveAboveButton.click();
    await expect(panel.moveBelowButton).toBeVisible();
  });

  test("fits into the space above the line", async function ({ page }) {
    const panel = new AskPanelPage(page);

    expect(await height(panel.root)).toBeLessThan(NEAR_TOP);
  });

  test("grows to its normal height when scrolling makes room", async function ({ page, run, largePullRequest }) {
    const files = new PullRequestFilesPage(page, run, largePullRequest);
    const panel = new AskPanelPage(page);

    await scrollTo(files.fileCodeCell(FILE, LINE), FURTHER_DOWN);

    await expect.poll(() => height(panel.root)).toBe(FULL_HEIGHT);
  });

  test("keeps its normal height when the page scrolls back", async function ({ page, run, largePullRequest }) {
    const files = new PullRequestFilesPage(page, run, largePullRequest);
    const panel = new AskPanelPage(page);
    await scrollTo(files.fileCodeCell(FILE, LINE), FURTHER_DOWN);
    await expect.poll(() => height(panel.root)).toBe(FULL_HEIGHT);

    await scrollTo(files.fileCodeCell(FILE, LINE), NEAR_TOP);

    expect(await height(panel.root)).toBe(FULL_HEIGHT);
  });

  test("keeps its normal height when it moves below the line and back", async function ({ page, run, largePullRequest }) {
    const files = new PullRequestFilesPage(page, run, largePullRequest);
    const panel = new AskPanelPage(page);
    await scrollTo(files.fileCodeCell(FILE, LINE), FURTHER_DOWN);
    await expect.poll(() => height(panel.root)).toBe(FULL_HEIGHT);
    await panel.moveBelowButton.click();
    await scrollTo(files.fileCodeCell(FILE, LINE), NEAR_TOP);

    await panel.moveAboveButton.click();

    await expect(panel.moveBelowButton).toBeVisible();
    expect(await height(panel.root)).toBe(FULL_HEIGHT);
  });
});
