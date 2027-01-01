import type { Route } from "@playwright/test";
import AskedRequests from "../src/model/AskedRequests";
import FakeAnswer from "../src/model/FakeAnswer";
import { expect, test } from "./e2eTest";
import AskPanelPage from "./pages/AskPanelPage";
import PullRequestFilesPage from "./pages/PullRequestFilesPage";

// Questions about the whole pull request, and when "Promote to comment" shows.
// Line 3 on the new side is the fixture's added `const trimmed = name.trim();`.
const LINE = 3;
const ANSWER = new FakeAnswer().text;

// "Ask about PR" is off by default (pr-line.spec.ts checks that); these tests tick it.
test.use({ optionalButtons: true });

test.describe("the PR button", function () {
  test("is shown once on the page", async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);

    await files.open("split");

    await expect(files.pullRequestButton).toHaveCount(1);
    await expect(files.pullRequestButton).toHaveText("Ask about PR");
  });

  test("opens a panel about the whole pull request", async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);
    const panel = new AskPanelPage(page);
    await files.open("split");

    await files.pullRequestButton.click();

    await expect(panel.title).toContainText("Whole pull request");
  });
});

test.describe("a question about the whole PR", function () {
  test("streams the model's answer into the panel", async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);
    const panel = new AskPanelPage(page);
    await files.open("split");

    await files.pullRequestButton.click();
    await panel.ask("What does this PR change? (streaming)");

    await expect(panel.lastAnswer).toHaveText(ANSWER);
  });

  test("tells the model it is about the whole pull request, with no file", async function ({ page, run, pullRequest, fakeApi }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);
    const panel = new AskPanelPage(page);
    const question = `What does this PR change? (target, ${test.info().project.name})`;
    await files.open("split");
    await files.pullRequestButton.click();
    await panel.ask(question);
    await expect(panel.lastAnswer).toHaveText(ANSWER);

    const requests = await fakeApi.requests();
    const asked = new AskedRequests();
    const request = asked.find(requests, question);
    if (request === undefined) {
      throw new Error("The fake Messages API never got the question");
    }

    const body = JSON.stringify(request.body);
    expect(body).toContain("<target>the whole pull request</target>");
    expect(body).not.toContain("<file>");
  });

  test("marks the PR button after its answer", async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);
    const panel = new AskPanelPage(page);
    await files.open("split");

    await files.pullRequestButton.click();
    await panel.ask("What does this PR change? (mark)");

    await expect(panel.lastAnswer).toHaveText(ANSWER);
    await expect(files.pullRequestButton).toHaveClass(/forgejo-ask-has-thread/);
  });
});

test.describe("Promote to comment", function () {
  test("is hidden on a PR thread with an answer", async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);
    const panel = new AskPanelPage(page);
    await files.open("split");
    await files.pullRequestButton.click();
    await panel.ask("What does this PR change? (promote)");
    await expect(panel.lastAnswer).toHaveText(ANSWER);
    await expect(panel.sendButton).toBeEnabled();

    await expect(panel.promoteButton).toBeHidden();
  });

  test("is hidden on a line thread before the first answer", async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);
    const panel = new AskPanelPage(page);
    // The question's request is held, so the answer never arrives while the test looks.
    const held: Route[] = [];
    await page.route(`${run.backendUrl}/v1/questions`, function (route) {
      held.push(route);
    });
    await files.open("split");
    await files.lineButton(LINE).click();

    await panel.ask("Why trim the name? (promote before the answer)");

    await expect.poll(function () {
      return held.length;
    }).toBe(1);
    await expect(panel.sendButton).toBeDisabled();
    await expect(panel.promoteButton).toBeHidden();
  });

  test("is shown on a line thread with an answer", async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);
    const panel = new AskPanelPage(page);
    await files.open("split");
    await files.lineButton(LINE).click();

    await panel.ask("Why trim the name? (promote)");

    await expect(panel.lastAnswer).toHaveText(ANSWER);
    await expect(panel.promoteButton).toBeVisible();
  });
});

test.describe("resolving a PR thread", function () {
  test.beforeEach(async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);
    const panel = new AskPanelPage(page);
    await files.open("split");
    await files.pullRequestButton.click();
    await panel.ask("What does this PR change? (resolve)");
    await expect(panel.lastAnswer).toHaveText(ANSWER);
    await expect(panel.sendButton).toBeEnabled();
    await expect(files.badge).toBeVisible();

    await panel.resolveButton.click();
  });

  test("removes the PR button's mark", async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);

    await expect(files.pullRequestButton).not.toHaveClass(/forgejo-ask-has-thread/);
  });

  test("leaves no thread in localStorage", async function ({ page, leftoverKeys }) {
    const panel = new AskPanelPage(page);
    await expect(panel.root).toBeHidden();

    expect(await leftoverKeys()).toEqual([]);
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
