import FakeAnswer from "../src/model/FakeAnswer";
import { expect, test } from "./e2eTest";
import AskPanelPage from "./pages/AskPanelPage";
import FileViewPage from "./pages/FileViewPage";
import PullRequestFilesPage from "./pages/PullRequestFilesPage";
import SettingsPopupPage from "./pages/SettingsPopupPage";
import TrustPage from "./pages/TrustPage";

// Trusted sites. The settings are preset but the site isn't trusted, as
// after an update or on a user's own match. The shims' GM storage survives a reload.
test.use({ siteTrusted: false });

const LINE = 3;
const ANSWER = new FakeAnswer().text;

test.describe("a site that isn't trusted", function () {
  let backendRequests: string[];

  test.beforeEach(async function ({ page, run, pullRequest }) {
    backendRequests = [];
    page.on("request", function (request) {
      if (request.url().startsWith(run.backendUrl)) {
        backendRequests.push(request.url());
      }
    });
    const files = new PullRequestFilesPage(page, run, pullRequest);
    await files.open("split");
  });

  test("greys out every Ask button", async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);
    const trust = new TrustPage(page);

    await expect(files.rowsWithoutButton).toHaveCount(0);
    await expect(trust.lockedButtons).toHaveCount(await files.codeRows.locator(".forgejo-ask-button").count());
  });

  test("names the site in a grey button's tooltip", async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);
    const host = new URL(run.forgejoOrigin).host;

    await expect(files.lineButton(LINE)).toHaveAttribute("title", `Forgejo Ask isn't enabled on ${host}. Click to trust this site.`);
  });

  test("shows the red badge", async function ({ page }) {
    await expect(new TrustPage(page).badge).toHaveText("⊘ Not trusted");
  });

  test("sends nothing to the backend, even with the dialog open", async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);
    const trust = new TrustPage(page);

    await trust.clickLocked(files.lineButton(LINE));
    await expect(trust.dialog).toBeVisible();

    expect(backendRequests).toEqual([]);
  });

  test("opens the dialog from the badge, naming the origin", async function ({ page, run }) {
    const trust = new TrustPage(page);

    await trust.badge.click();

    await expect(trust.dialog).toContainText(`Do you want to trust ${run.forgejoOrigin}?`);
  });

  test("ignores a click the page's own script makes on Trust", async function ({ page }) {
    const trust = new TrustPage(page);
    await trust.badge.click();

    await trust.trustButton.evaluate(function (button) {
      if (button instanceof HTMLElement) {
        button.click();
      }
    });

    await expect(trust.dialog).toBeVisible();
    await expect(trust.badge).toBeVisible();
  });

  test("changes nothing on Cancel", async function ({ page }) {
    const trust = new TrustPage(page);
    await trust.badge.click();

    await trust.cancelButton.click();

    await expect(trust.dialog).toHaveCount(0);
    await expect(trust.badge).toBeVisible();
  });

  test("answers in the clicked line's panel after Trust, without a reload", async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);
    const trust = new TrustPage(page);
    const panel = new AskPanelPage(page);
    await trust.clickLocked(files.lineButton(LINE));

    await trust.trustButton.click();
    await panel.ask("Why trim the name? (trust)");

    await expect(panel.lastAnswer).toHaveText(ANSWER);
    await expect(trust.lockedButtons).toHaveCount(0);
    await expect(trust.badge).toHaveCount(0);
  });

  test("leaves nothing behind after Trust, a question and Resolve", async function ({
    page,
    run,
    pullRequest,
    leftoverKeys,
    forgejoWrites,
    forgejoApi,
  }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);
    const trust = new TrustPage(page);
    const panel = new AskPanelPage(page);
    await trust.clickLocked(files.lineButton(LINE));
    await trust.trustButton.click();
    await panel.ask("Why trim the name? (trust, resolve)");
    await expect(panel.lastAnswer).toHaveText(ANSWER);
    await expect(panel.sendButton).toBeEnabled();

    await panel.resolveButton.click();

    await expect(panel.root).toBeHidden();
    const keys = await leftoverKeys();
    const comments = await forgejoApi.listIssueComments(run.repository, pullRequest);
    const reviews = await forgejoApi.listReviews(run.repository, pullRequest);
    expect({ keys, writes: forgejoWrites.writes, comments, reviews }).toEqual({ keys: [], writes: [], comments: [], reviews: [] });
  });

  test("adds nothing to the page after Off on this site and a reload", async function ({ page }) {
    const trust = new TrustPage(page);
    await trust.badge.click();
    await trust.switchOffButton.click();

    await page.reload({ waitUntil: "load" });

    await expect(page.locator("[class*='forgejo-ask']")).toHaveCount(0);
  });

  test("is shown again once the settings popup switches it back on", async function ({ page, run }) {
    const trust = new TrustPage(page);
    const popup = new SettingsPopupPage(page);
    await trust.badge.click();
    await trust.switchOffButton.click();
    await popup.open();

    await popup.switchOnButton(run.forgejoOrigin).click();

    await expect(trust.badge).toBeVisible();
  });

  test("deletes its threads when the settings popup removes its trust", async function ({ page, run, pullRequest, leftoverKeys }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);
    const trust = new TrustPage(page);
    const panel = new AskPanelPage(page);
    const popup = new SettingsPopupPage(page);
    await trust.clickLocked(files.lineButton(LINE));
    await trust.trustButton.click();
    await panel.ask("Why trim the name? (purge)");
    await expect(panel.lastAnswer).toHaveText(ANSWER);
    await expect(panel.sendButton).toBeEnabled();
    await expect(files.badge).toHaveText("Ask: 1 open thread");
    await popup.open();

    await popup.removeSiteButton(run.forgejoOrigin).click();

    await expect(trust.badge).toBeVisible();
    expect(await leftoverKeys()).toEqual([]);
  });
});

test.describe("a file view of a site that isn't trusted", function () {
  const FILE = "src/Greeter.ts";

  test("greys out every button", async function ({ page, run, pageCommit }) {
    const file = new FileViewPage(page, run);
    const trust = new TrustPage(page);

    await file.open("branch", pageCommit.branch, FILE);

    await expect(file.rowsWithoutButton).toHaveCount(0);
    await expect(trust.lockedButtons).toHaveCount((await file.codeRows.count()) + 1);
  });

  test("gets its usual buttons after Trust", async function ({ page, run, pageCommit }) {
    const file = new FileViewPage(page, run);
    const trust = new TrustPage(page);
    await file.open("branch", pageCommit.branch, FILE);
    await trust.badge.click();

    await trust.trustButton.click();

    await expect(trust.lockedButtons).toHaveCount(0);
    await expect(file.rowsWithoutButton).toHaveCount(0);
  });
});
