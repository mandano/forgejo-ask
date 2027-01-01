import type { Locator } from "@playwright/test";
import { expect, test } from "./e2eTest";
import AskPanelPage from "./pages/AskPanelPage";
import PullRequestFilesPage from "./pages/PullRequestFilesPage";
import SignInPage from "./pages/SignInPage";

// The Ask panel and Forgejo's comment form open at the same place, below their line. Whichever opens
// second must not cover the other, and the form is never closed or changed. Nothing is asked or posted.
const LINE = 3;
const LOWER_LINE = 5;

type Edges = { top: number; bottom: number };

async function edges(locator: Locator): Promise<Edges> {
  const bounds = await locator.boundingBox();
  if (bounds === null) {
    throw new Error("The element has no box");
  }

  return { top: bounds.y, bottom: bounds.y + bounds.height };
}

/** How far the lower element starts below the upper one's end; negative while they overlap. */
async function gap(upper: Locator, lower: Locator): Promise<number> {
  const upperEdges = await edges(upper);
  const lowerEdges = await edges(lower);
  return lowerEdges.top - upperEdges.bottom;
}

for (const style of ["split", "unified"] as const) {
  test.describe(`a comment form and the panel on one line in ${style} view`, function () {
    test.beforeEach(async function ({ page, run, pullRequest }) {
      const signIn = new SignInPage(page, run);
      const files = new PullRequestFilesPage(page, run, pullRequest);
      await signIn.signIn();
      await files.open(style);
    });

    test("opening the form minimizes the panel above the line", async function ({ page, run, pullRequest }) {
      const files = new PullRequestFilesPage(page, run, pullRequest);
      const panel = new AskPanelPage(page);
      await files.lineButton(LINE).click();
      await expect(panel.input).toBeVisible();

      await files.commentButton(LINE).click();

      await expect(panel.restoreButton).toBeVisible();
      await expect(files.commentForm(LINE)).toBeVisible();
      expect(await gap(panel.root, files.codeCell(LINE))).toBeGreaterThanOrEqual(0);
    });

    test("a restored panel goes below the form", async function ({ page, run, pullRequest }) {
      const files = new PullRequestFilesPage(page, run, pullRequest);
      const panel = new AskPanelPage(page);
      await files.lineButton(LINE).click();
      await files.commentButton(LINE).click();

      await panel.restoreButton.click();

      await expect(panel.input).toBeVisible();
      expect(await gap(files.commentForm(LINE), panel.root)).toBeGreaterThanOrEqual(0);
    });

    test("a panel opened second goes below the form", async function ({ page, run, pullRequest }) {
      const files = new PullRequestFilesPage(page, run, pullRequest);
      const panel = new AskPanelPage(page);
      await files.commentButton(LINE).click();
      await expect(files.commentForm(LINE)).toBeVisible();

      await files.lineButton(LINE).click();

      await expect(panel.input).toBeVisible();
      expect(await gap(files.commentForm(LINE), panel.root)).toBeGreaterThanOrEqual(0);
    });

    test("a panel opened second keeps the comment's text", async function ({ page, run, pullRequest }) {
      const files = new PullRequestFilesPage(page, run, pullRequest);
      const panel = new AskPanelPage(page);
      await files.commentButton(LINE).click();
      await files.commentText(LINE).fill("half a comment");

      await files.lineButton(LINE).click();

      await expect(panel.input).toBeVisible();
      await expect(files.commentText(LINE)).toHaveValue("half a comment");
    });

    test("the panel stays below a form that grows", async function ({ page, run, pullRequest }) {
      const files = new PullRequestFilesPage(page, run, pullRequest);
      const panel = new AskPanelPage(page);
      await files.commentButton(LINE).click();
      await expect(files.commentForm(LINE)).toBeVisible();
      await files.lineButton(LINE).click();
      const before = await edges(files.commentForm(LINE));

      await files.commentText(LINE).evaluate(function (element) {
        const box = element.getBoundingClientRect();
        element.setAttribute("style", `height: ${box.height + 80}px`);
      });

      await expect.poll(async () => (await edges(files.commentForm(LINE))).bottom).toBeGreaterThan(before.bottom);
      await expect.poll(() => gap(files.commentForm(LINE), panel.root)).toBeGreaterThanOrEqual(0);
    });

    test("the panel returns to its line when the form is cancelled", async function ({ page, run, pullRequest }) {
      const files = new PullRequestFilesPage(page, run, pullRequest);
      const panel = new AskPanelPage(page);
      await files.commentButton(LINE).click();
      await expect(files.commentForm(LINE)).toBeVisible();
      await files.lineButton(LINE).click();
      await expect(panel.input).toBeVisible();

      await files.commentCancelButton(LINE).click();

      await expect(files.commentForm(LINE)).toHaveCount(0);
      await expect.poll(() => gap(files.codeCell(LINE), panel.root)).toBeLessThanOrEqual(10);
    });

    test("a form further up leaves the panel in full, at its line", async function ({ page, run, pullRequest }) {
      const files = new PullRequestFilesPage(page, run, pullRequest);
      const panel = new AskPanelPage(page);
      await files.lineButton(LOWER_LINE).click();

      await files.commentButton(LINE).click();

      await expect(files.commentForm(LINE)).toBeVisible();
      await expect.poll(() => gap(files.codeCell(LOWER_LINE), panel.root)).toBeGreaterThanOrEqual(0);
      await expect(panel.input).toBeVisible();
    });

    test("sends no write request to Forgejo and stores no thread", async function ({ page, run, pullRequest, forgejoWrites, leftoverKeys }) {
      const files = new PullRequestFilesPage(page, run, pullRequest);
      const panel = new AskPanelPage(page);
      const before = forgejoWrites.writes.length;
      await files.lineButton(LINE).click();
      await files.commentButton(LINE).click();

      await panel.restoreButton.click();

      await expect(panel.input).toBeVisible();
      expect(forgejoWrites.writes.length).toBe(before);
      expect(await leftoverKeys()).toEqual([]);
    });
  });
}
