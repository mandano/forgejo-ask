import AskedRequests from "../src/model/AskedRequests";
import FakeAnswer from "../src/model/FakeAnswer";
import { expect, test } from "./e2eTest";
import AskPanelPage from "./pages/AskPanelPage";
import FileViewPage from "./pages/FileViewPage";

// Questions on a file view, of the project's `pages/<project>` branch:
// its name holds a `/`, so the URL alone doesn't tell the ref from the path. The file has six
// lines; line 3 is `const trimmed = name.trim();`.
const FILE = "src/Greeter.ts";
const LINES = 6;
const LINE = 3;
const ANSWER = new FakeAnswer().text;

test.describe("a file view of a branch with a slash in its name", function () {
  test("gets an Ask button on every line", async function ({ page, run, pageCommit }) {
    const file = new FileViewPage(page, run);

    await file.open("branch", pageCommit.branch, FILE);

    await expect(file.codeRows).toHaveCount(LINES);
    await expect(file.rowsWithoutButton).toHaveCount(0);
  });

  test("shows \"Ask about this file\" in the file's header", async function ({ page, run, pageCommit }) {
    const file = new FileViewPage(page, run);

    await file.open("branch", pageCommit.branch, FILE);

    await expect(file.fileButton).toHaveCount(1);
  });

  test("has no page button", async function ({ page, run, pageCommit }) {
    const file = new FileViewPage(page, run);

    await file.open("branch", pageCommit.branch, FILE);

    await expect(file.pageButton).toHaveCount(0);
  });
});

test.describe("a file view of a commit", function () {
  test("gets an Ask button on every line when the URL holds the full sha", async function ({ page, run, pageCommit }) {
    const file = new FileViewPage(page, run);

    await file.open("commit", pageCommit.sha, FILE);

    await expect(file.codeRows).toHaveCount(LINES);
    await expect(file.rowsWithoutButton).toHaveCount(0);
  });
});

test.describe("a line question on a file view", function () {
  test("streams the model's answer into the panel", async function ({ page, run, pageCommit }) {
    const file = new FileViewPage(page, run);
    const panel = new AskPanelPage(page);
    await file.open("branch", pageCommit.branch, FILE);

    await file.clickLineButton(LINE);
    await panel.ask("Why trim the name? (file view, streaming)");

    await expect(panel.lastAnswer).toHaveText(ANSWER);
  });

  test("tells the model the branch, the commit, the line and the file's text", async function ({ page, run, pageCommit, fakeApi }) {
    const file = new FileViewPage(page, run);
    const panel = new AskPanelPage(page);
    const question = `Why trim the name? (file view, context, ${test.info().project.name})`;
    await file.open("branch", pageCommit.branch, FILE);
    await file.clickLineButton(LINE);
    await panel.ask(question);
    await expect(panel.lastAnswer).toHaveText(ANSWER);

    const requests = await fakeApi.requests();
    const asked = new AskedRequests();
    const request = asked.find(requests, question);
    if (request === undefined) {
      throw new Error("The fake Messages API never got the question");
    }

    const body = JSON.stringify(request.body);
    expect(body).toContain(`>${pageCommit.branch}</ref>`);
    expect(body).toContain(`<commit>${pageCommit.sha}</commit>`);
    expect(body).toContain(`<file>${FILE}</file>`);
    expect(body).toContain("<target>line 3 of the file</target>");
    expect(body).toContain("const trimmed = name.trim();");
  });

  test("never offers Promote to comment", async function ({ page, run, pageCommit }) {
    const file = new FileViewPage(page, run);
    const panel = new AskPanelPage(page);
    await file.open("branch", pageCommit.branch, FILE);
    await file.clickLineButton(LINE);

    await panel.ask("Why trim the name? (file view, promote)");

    await expect(panel.lastAnswer).toHaveText(ANSWER);
    await expect(panel.sendButton).toBeEnabled();
    await expect(panel.promoteButton).toBeHidden();
  });
});

test.describe("a file view thread after a reload", function () {
  test.beforeEach(async function ({ page, run, pageCommit }) {
    const file = new FileViewPage(page, run);
    const panel = new AskPanelPage(page);
    await file.open("branch", pageCommit.branch, FILE);
    await file.clickLineButton(LINE);
    await panel.ask("Why trim the name? (file view, reload)");
    await expect(panel.lastAnswer).toHaveText(ANSWER);
    // The full text shows before the stream ends; a reload any earlier aborts the answer.
    await expect(panel.sendButton).toBeEnabled();
    await expect(file.badge).toBeVisible();

    await file.reload();
  });

  test("marks the line's button", async function ({ page, run }) {
    const file = new FileViewPage(page, run);

    await expect(file.lineButton(LINE)).toHaveClass(/forgejo-ask-has-thread/);
  });

  test("is counted by the badge", async function ({ page, run }) {
    const file = new FileViewPage(page, run);

    await expect(file.badge).toHaveText("Ask: 1 open thread");
  });
});

test.describe("a question about the whole file", function () {
  test("opens a panel about the whole file", async function ({ page, run, pageCommit }) {
    const file = new FileViewPage(page, run);
    const panel = new AskPanelPage(page);
    await file.open("branch", pageCommit.branch, FILE);

    await file.fileButton.click();

    await expect(panel.title).toHaveText(`${FILE} · whole file`);
  });

  test("tells the model it is about the whole file", async function ({ page, run, pageCommit, fakeApi }) {
    const file = new FileViewPage(page, run);
    const panel = new AskPanelPage(page);
    const question = `What does this file do? (target, ${test.info().project.name})`;
    await file.open("branch", pageCommit.branch, FILE);
    await file.fileButton.click();
    await panel.ask(question);
    await expect(panel.lastAnswer).toHaveText(ANSWER);

    const requests = await fakeApi.requests();
    const asked = new AskedRequests();
    const request = asked.find(requests, question);
    if (request === undefined) {
      throw new Error("The fake Messages API never got the question");
    }

    const body = JSON.stringify(request.body);
    expect(body).toContain("<target>the whole file</target>");
  });
});

test.describe("resolving a file view thread", function () {
  test.beforeEach(async function ({ page, run, pageCommit }) {
    const file = new FileViewPage(page, run);
    const panel = new AskPanelPage(page);
    await file.open("branch", pageCommit.branch, FILE);
    await file.clickLineButton(LINE);
    await panel.ask("Why trim the name? (file view, resolve)");
    await expect(panel.lastAnswer).toHaveText(ANSWER);
    await expect(panel.sendButton).toBeEnabled();
    await expect(file.badge).toBeVisible();

    await panel.resolveButton.click();
  });

  test("removes the line's mark", async function ({ page, run }) {
    const file = new FileViewPage(page, run);

    await expect(file.lineButton(LINE)).not.toHaveClass(/forgejo-ask-has-thread/);
  });

  test("hides the badge", async function ({ page, run }) {
    const file = new FileViewPage(page, run);

    await expect(file.badge).toBeHidden();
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
