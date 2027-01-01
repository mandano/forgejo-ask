import AskedRequests from "../src/model/AskedRequests";
import FakeAnswer from "../src/model/FakeAnswer";
import { expect, test } from "./e2eTest";
import AskPanelPage from "./pages/AskPanelPage";
import CommitPage from "./pages/CommitPage";

// Questions on a single commit's page. The commit is the project's
// `pages/<project>` branch head; line 3 on its new side is the added `const trimmed = name.trim();`.
const LINE = 3;
const ANSWER = new FakeAnswer().text;

// "Ask about commit" is off by default, like "Ask about PR"; these tests tick it.
test.use({ optionalButtons: true });

test.describe("a commit page", function () {
  test("gets an Ask button on every code row", async function ({ page, run, pageCommit }) {
    const commit = new CommitPage(page, run);

    await commit.open(pageCommit.sha);

    await expect(commit.codeRows).not.toHaveCount(0);
    await expect(commit.rowsWithoutButton).toHaveCount(0);
  });

  test("shows \"Ask about commit\" once", async function ({ page, run, pageCommit }) {
    const commit = new CommitPage(page, run);

    await commit.open(pageCommit.sha);

    await expect(commit.commitButton).toHaveCount(1);
    await expect(commit.commitButton).toHaveText("Ask about commit");
  });

  test("gets its buttons when the URL holds a short sha", async function ({ page, run, pageCommit }) {
    const commit = new CommitPage(page, run);
    const shortSha = pageCommit.sha.slice(0, 7);

    await commit.open(shortSha);

    await expect(commit.lineButton(LINE)).toBeVisible();
  });
});

test.describe("a line question on a commit", function () {
  test("streams the model's answer into the panel", async function ({ page, run, pageCommit }) {
    const commit = new CommitPage(page, run);
    const panel = new AskPanelPage(page);
    await commit.open(pageCommit.sha);

    await commit.lineButton(LINE).click();
    await panel.ask("Why trim the name? (commit, streaming)");

    await expect(panel.lastAnswer).toHaveText(ANSWER);
  });

  test("tells the model the commit, its message and the line", async function ({ page, run, pageCommit, fakeApi }) {
    const commit = new CommitPage(page, run);
    const panel = new AskPanelPage(page);
    const project = test.info().project.name;
    const question = `Why trim the name? (commit, context, ${project})`;
    await commit.open(pageCommit.sha);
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
    expect(body).toContain(`<commit>${pageCommit.sha}</commit>`);
    expect(body).toContain(`<commit_title>Trim the name (pages, ${project})</commit_title>`);
    expect(body).toContain("So that a name typed with spaces is greeted without them.");
    expect(body).toContain("<target>line 3 of the new version of the file</target>");
  });

  test("never offers Promote to comment", async function ({ page, run, pageCommit }) {
    const commit = new CommitPage(page, run);
    const panel = new AskPanelPage(page);
    await commit.open(pageCommit.sha);
    await commit.lineButton(LINE).click();

    await panel.ask("Why trim the name? (commit, promote)");

    await expect(panel.lastAnswer).toHaveText(ANSWER);
    await expect(panel.sendButton).toBeEnabled();
    await expect(panel.promoteButton).toBeHidden();
  });
});

test.describe("a commit thread after a reload", function () {
  test.beforeEach(async function ({ page, run, pageCommit }) {
    const commit = new CommitPage(page, run);
    const panel = new AskPanelPage(page);
    await commit.open(pageCommit.sha);
    await commit.lineButton(LINE).click();
    await panel.ask("Why trim the name? (commit, reload)");
    await expect(panel.lastAnswer).toHaveText(ANSWER);
    // The full text shows before the stream ends; a reload any earlier aborts the answer.
    await expect(panel.sendButton).toBeEnabled();
    await expect(commit.badge).toBeVisible();

    await commit.reload();
  });

  test("marks the line's button", async function ({ page, run }) {
    const commit = new CommitPage(page, run);

    await expect(commit.lineButton(LINE)).toHaveClass(/forgejo-ask-has-thread/);
  });

  test("is counted by the badge", async function ({ page, run }) {
    const commit = new CommitPage(page, run);

    await expect(commit.badge).toHaveText("Ask: 1 open thread");
  });
});

test.describe("a question about the whole commit", function () {
  test("opens a panel about the whole commit", async function ({ page, run, pageCommit }) {
    const commit = new CommitPage(page, run);
    const panel = new AskPanelPage(page);
    await commit.open(pageCommit.sha);

    await commit.commitButton.click();

    await expect(panel.title).toContainText("Whole commit");
  });

  test("tells the model it is about the whole commit, with no file", async function ({ page, run, pageCommit, fakeApi }) {
    const commit = new CommitPage(page, run);
    const panel = new AskPanelPage(page);
    const question = `What does this commit change? (target, ${test.info().project.name})`;
    await commit.open(pageCommit.sha);
    await commit.commitButton.click();
    await panel.ask(question);
    await expect(panel.lastAnswer).toHaveText(ANSWER);

    const requests = await fakeApi.requests();
    const asked = new AskedRequests();
    const request = asked.find(requests, question);
    if (request === undefined) {
      throw new Error("The fake Messages API never got the question");
    }

    const body = JSON.stringify(request.body);
    expect(body).toContain("<target>the whole commit</target>");
    expect(body).not.toContain("<file>");
  });
});

test.describe("resolving a commit thread", function () {
  test.beforeEach(async function ({ page, run, pageCommit }) {
    const commit = new CommitPage(page, run);
    const panel = new AskPanelPage(page);
    await commit.open(pageCommit.sha);
    await commit.lineButton(LINE).click();
    await panel.ask("Why trim the name? (commit, resolve)");
    await expect(panel.lastAnswer).toHaveText(ANSWER);
    await expect(panel.sendButton).toBeEnabled();
    await expect(commit.badge).toBeVisible();

    await panel.resolveButton.click();
  });

  test("removes the line's mark", async function ({ page, run }) {
    const commit = new CommitPage(page, run);

    await expect(commit.lineButton(LINE)).not.toHaveClass(/forgejo-ask-has-thread/);
  });

  test("hides the badge", async function ({ page, run }) {
    const commit = new CommitPage(page, run);

    await expect(commit.badge).toBeHidden();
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
});
