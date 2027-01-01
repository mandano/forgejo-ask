import AskedRequests from "../src/model/AskedRequests";
import FakeAnswer from "../src/model/FakeAnswer";
import { expect, test } from "./e2eTest";
import AskPanelPage from "./pages/AskPanelPage";
import CommitPage from "./pages/CommitPage";

// A commit opened from a PR's "Commits" tab (`/pulls/{n}/commits/{sha}`). It is the same commit as on
// its own page (`/commit/{sha}`, commit-page.spec.ts), so both show the same threads. Line 3 on its new
// side is the added `const trimmed = name.trim();`.
const LINE = 3;
const ANSWER = new FakeAnswer().text;

test.use({ optionalButtons: true });

test.describe("a commit opened from a PR's Commits tab", function () {
  test("gets an Ask button on every code row", async function ({ page, run, pullRequest }) {
    const commit = new CommitPage(page, run);

    await commit.openFromPullRequest(pullRequest);

    await expect(commit.codeRows).not.toHaveCount(0);
    await expect(commit.rowsWithoutButton).toHaveCount(0);
  });

  test("shows \"Ask about commit\" once", async function ({ page, run, pullRequest }) {
    const commit = new CommitPage(page, run);

    await commit.openFromPullRequest(pullRequest);

    await expect(commit.commitButton).toHaveCount(1);
    await expect(commit.commitButton).toHaveText("Ask about commit");
  });

  test("tells the model the commit and its message", async function ({ page, run, pullRequest, fakeApi }) {
    const commit = new CommitPage(page, run);
    const panel = new AskPanelPage(page);
    const project = test.info().project.name;
    const question = `Why trim the name? (PR commit, context, ${project})`;
    await commit.openFromPullRequest(pullRequest);
    await commit.lineButton(LINE).click();
    await panel.ask(question);
    await expect(panel.lastAnswer).toHaveText(ANSWER);

    const requests = await fakeApi.requests();
    const asked = new AskedRequests();
    const request = asked.find(requests, question);
    if (request === undefined) {
      throw new Error("The fake Messages API never got the question");
    }

    const body = JSON.stringify(request.body);
    expect(body).toContain(`<commit>${commit.sha}</commit>`);
    expect(body).toContain(`<commit_title>Trim the name (${project})</commit_title>`);
  });
});

test.describe("a thread on a commit opened from a PR", function () {
  test.beforeEach(async function ({ page, run, pullRequest }) {
    const commit = new CommitPage(page, run);
    const panel = new AskPanelPage(page);
    await commit.openFromPullRequest(pullRequest);
    await commit.lineButton(LINE).click();
    await panel.ask("Why trim the name? (PR commit, thread)");
    await expect(panel.lastAnswer).toHaveText(ANSWER);
    // The full text shows before the stream ends; a reload any earlier aborts the answer.
    await expect(panel.sendButton).toBeEnabled();
    await expect(commit.badge).toBeVisible();
  });

  test("shows on the commit's own page too", async function ({ page, run }) {
    const commit = new CommitPage(page, run);

    await commit.open(commit.sha);

    await expect(commit.lineButton(LINE)).toHaveClass(/forgejo-ask-has-thread/);
  });

  test("leaves nothing in localStorage once resolved", async function ({ page, leftoverKeys }) {
    const panel = new AskPanelPage(page);

    await panel.resolveButton.click();
    await expect(panel.root).toBeHidden();

    expect(await leftoverKeys()).toEqual([]);
  });

  test("sends no write request to Forgejo, from asking to resolving", async function ({ page, forgejoWrites }) {
    const panel = new AskPanelPage(page);

    await panel.resolveButton.click();
    await expect(panel.root).toBeHidden();

    expect(forgejoWrites.writes).toEqual([]);
  });

  test("leaves no comment or review on the PR", async function ({ page, run, pullRequest, forgejoApi }) {
    const panel = new AskPanelPage(page);

    await panel.resolveButton.click();
    await expect(panel.root).toBeHidden();

    expect(await forgejoApi.listIssueComments(run.repository, pullRequest)).toEqual([]);
    expect(await forgejoApi.listReviews(run.repository, pullRequest)).toEqual([]);
  });
});
