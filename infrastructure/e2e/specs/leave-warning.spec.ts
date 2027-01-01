import type { Dialog, Route } from "@playwright/test";
import FakeAnswer from "../src/model/FakeAnswer";
import { expect, test } from "./e2eTest";
import AskPanelPage from "./pages/AskPanelPage";
import PullRequestFilesPage from "./pages/PullRequestFilesPage";

// Leaving the page while an answer arrives would lose the question and the answer so far (a thread
// is stored only once its answer is complete), so the browser asks first. The question's request is
// held by the route until the test lets it through, so the answer is reliably still arriving.
const LINE = 3;
const ANSWER = new FakeAnswer().text;

test.describe("leaving the page", function () {
  test("asks for confirmation while an answer is arriving", async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);
    const panel = new AskPanelPage(page);
    const held: Route[] = [];
    await page.route(`${run.backendUrl}/v1/questions`, function (route) {
      held.push(route);
    });
    await files.open("split");
    await files.lineButton(LINE).click();
    await panel.ask("Why trim the name? (leaving)");
    await expect.poll(function () {
      return held.length;
    }).toBe(1);
    const dialogs: string[] = [];
    page.on("dialog", function (dialog: Dialog) {
      dialogs.push(dialog.type());
      void dialog.dismiss();
    });

    await page.close({ runBeforeUnload: true });

    await expect.poll(function () {
      return dialogs;
    }).toEqual(["beforeunload"]);
  });

  test("doesn't ask once the answer is complete", async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);
    const panel = new AskPanelPage(page);
    await files.open("split");
    await files.lineButton(LINE).click();
    await panel.ask("Why trim the name? (left after the answer)");
    await expect(panel.lastAnswer).toHaveText(ANSWER);
    await expect(panel.sendButton).toBeEnabled();
    const dialogs: string[] = [];
    page.on("dialog", function (dialog: Dialog) {
      dialogs.push(dialog.type());
      void dialog.dismiss();
    });
    const closed = page.waitForEvent("close");

    await page.close({ runBeforeUnload: true });

    await closed;
    expect(dialogs).toEqual([]);
  });
});
