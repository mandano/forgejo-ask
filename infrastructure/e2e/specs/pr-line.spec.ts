import AskedRequests from "../src/model/AskedRequests";
import FakeAnswer from "../src/model/FakeAnswer";
import SecretLeakCheck from "../src/privacy/SecretLeakCheck";
import { expect, test } from "./e2eTest";
import AskPanelPage from "./pages/AskPanelPage";
import PullRequestFilesPage from "./pages/PullRequestFilesPage";

// A line question on a PR's "Files changed" page, from the button to Resolve.
// Line 3 on the new side is the fixture's added `const trimmed = name.trim();`.
const LINE = 3;
const ANSWER = new FakeAnswer().text;

test.describe("the Ask buttons", function () {
  test("every code row has one in split view", async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);

    await files.open("split");

    await expect(files.codeRows.first()).toBeAttached();
    await expect(files.rowsWithoutButton).toHaveCount(0);
  });

  test("every code row has one in unified view", async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);

    await files.open("unified");

    await expect(files.codeRows.first()).toBeAttached();
    await expect(files.rowsWithoutButton).toHaveCount(0);
  });

  test("no file header has one by default", async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);

    await files.open("split");

    await expect(files.fileBoxes.first()).toBeAttached();
    await expect(files.fileButtons).toHaveCount(0);
  });

  test("the page has no Ask about PR button by default", async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);

    await files.open("split");

    await expect(files.codeRows.first()).toBeAttached();
    await expect(files.pageButton).toHaveCount(0);
  });
});

test.describe("a line question", function () {
  test("streams the model's answer into the panel", async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);
    const panel = new AskPanelPage(page);
    await files.open("split");
    await panel.recordAnswerTexts();

    await files.lineButton(LINE).click();
    await panel.ask("Why trim the name? (streaming)");

    await expect(panel.lastAnswer).toHaveText(ANSWER);
    const texts = await panel.answerTexts();
    const partial = texts.filter(function (text) {
      return text.length < ANSWER.length && ANSWER.startsWith(text);
    });
    expect(partial.length).toBeGreaterThan(0);
  });

  test("is asked in unified view too", async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);
    const panel = new AskPanelPage(page);
    await files.open("unified");

    await files.lineButton(LINE).click();
    await panel.ask("Why trim the name? (unified)");

    await expect(panel.lastAnswer).toHaveText(ANSWER);
  });

  test("sends the whole thread with a follow-up: 3 turns", async function ({ page, run, pullRequest, fakeApi }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);
    const panel = new AskPanelPage(page);
    const followUp = `And the exclamation mark? (${test.info().project.name})`;
    await files.open("split");
    await files.lineButton(LINE).click();
    await panel.ask("Why trim the name? (follow-up)");
    await expect(panel.answers).toHaveCount(1);
    await expect(panel.lastAnswer).toHaveText(ANSWER);

    await panel.ask(followUp);

    await expect(panel.answers).toHaveCount(2);
    await expect(panel.lastAnswer).toHaveText(ANSWER);
    const requests = await fakeApi.requests();
    const asked = new AskedRequests();
    const request = asked.find(requests, followUp);
    if (request === undefined) {
      throw new Error("The fake Messages API never got the follow-up");
    }

    expect(asked.turnCount(request)).toBe(3);
  });

  test("never sends the shared secret to the model", async function ({ page, run, pullRequest, fakeApi }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);
    const panel = new AskPanelPage(page);
    await files.open("split");

    await files.lineButton(LINE).click();
    await panel.ask("Why trim the name? (secret)");

    await expect(panel.lastAnswer).toHaveText(ANSWER);
    const requests = await fakeApi.requests();
    const check = new SecretLeakCheck(run.secret);
    expect(check.leaks(requests)).toBe(false);
  });
});

test.describe("an open thread after a reload", function () {
  test.beforeEach(async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);
    const panel = new AskPanelPage(page);
    await files.open("split");
    await files.lineButton(LINE).click();
    await panel.ask("Why trim the name? (reload)");
    await expect(panel.lastAnswer).toHaveText(ANSWER);
    // The full text shows before the stream ends; a reload any earlier aborts the answer.
    await expect(panel.sendButton).toBeEnabled();
    await expect(files.badge).toBeVisible();

    await files.reload();
  });

  test("marks the line's button", async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);

    await expect(files.lineButton(LINE)).toHaveClass(/forgejo-ask-has-thread/);
  });

  test("is counted by the badge", async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);

    await expect(files.badge).toHaveText("Ask: 1 open thread");
  });

  test("shows its answer again when its button is clicked", async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);
    const panel = new AskPanelPage(page);

    await files.lineButton(LINE).click();

    await expect(panel.lastAnswer).toHaveText(ANSWER);
  });
});

test.describe("Resolve", function () {
  test.beforeEach(async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);
    const panel = new AskPanelPage(page);
    await files.open("split");
    await files.lineButton(LINE).click();
    await panel.ask("Why trim the name? (resolve)");
    await expect(panel.lastAnswer).toHaveText(ANSWER);
    await expect(panel.sendButton).toBeEnabled();
    await expect(files.badge).toBeVisible();

    await panel.resolveButton.click();
  });

  test("hides the panel", async function ({ page }) {
    const panel = new AskPanelPage(page);

    await expect(panel.root).toBeHidden();
  });

  test("removes the line's mark", async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);

    await expect(files.lineButton(LINE)).not.toHaveClass(/forgejo-ask-has-thread/);
  });

  test("hides the badge", async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);

    await expect(files.badge).toBeHidden();
  });

  test("leaves no thread in localStorage", async function ({ page, leftoverKeys }) {
    const panel = new AskPanelPage(page);
    await expect(panel.root).toBeHidden();

    expect(await leftoverKeys()).toEqual([]);
  });

  test("leaves no thread after a reload", async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);
    const panel = new AskPanelPage(page);
    await expect(panel.root).toBeHidden();

    await files.reload();

    await expect(files.badge).toBeHidden();
  });

  test("sent no write request to Forgejo, from asking to resolving", async function ({ page, forgejoWrites }) {
    const panel = new AskPanelPage(page);
    await expect(panel.root).toBeHidden();

    expect(forgejoWrites.writes).toEqual([]);
  });

  test("leaves the PR without comments and reviews", async function ({ page, run, pullRequest, forgejoApi }) {
    const panel = new AskPanelPage(page);
    await expect(panel.root).toBeHidden();

    const comments = await forgejoApi.listIssueComments(run.repository, pullRequest);
    const reviews = await forgejoApi.listReviews(run.repository, pullRequest);
    expect({ comments, reviews }).toEqual({ comments: [], reviews: [] });
  });
});
