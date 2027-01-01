import AskedRequests from "../src/model/AskedRequests";
import FakeAnswer from "../src/model/FakeAnswer";
import { expect, test } from "./e2eTest";
import AskPanelPage from "./pages/AskPanelPage";
import PullRequestFilesPage from "./pages/PullRequestFilesPage";

// Content Forgejo adds after the page loaded gets Ask buttons too. The large
// PR adds four files to a Forgejo with MAX_GIT_DIFF_FILES = 2 and MAX_GIT_DIFF_LINES = 30:
// src/Calendar.ts is too long and loads on "Load diff"; src/Timer.ts and src/Watch.ts come with
// "Show more". Line 29 of src/Calendar.ts is `const name = Calendar.MONTHS[month - 1];`, and line
// 2 of src/Timer.ts its `elapsed` method.
const LONG_FILE = "src/Calendar.ts";
const LONG_FILE_LINE = 29;
const TIMER = "src/Timer.ts";
const TIMER_LINE = 2;
const MORE_FILES = [TIMER, "src/Watch.ts"];
const ANSWER = new FakeAnswer().text;

// The headers' "Ask about file" buttons are off by default; loaded files must get them too.
test.use({ optionalButtons: true });

test.describe("Show more", function () {
  test("is needed for the files past the limit", async function ({ page, run, largePullRequest }) {
    const files = new PullRequestFilesPage(page, run, largePullRequest);

    await files.open("split");

    await expect(files.showMoreButton).toBeVisible();
    await expect(files.fileBox(TIMER)).toHaveCount(0);
  });

  for (const filePath of MORE_FILES) {
    test(`adds ${filePath} with a button on every code row`, async function ({ page, run, largePullRequest }) {
      const files = new PullRequestFilesPage(page, run, largePullRequest);
      await files.open("split");

      await files.showMoreButton.click();

      await expect(files.codeRowsIn(filePath).first()).toBeAttached();
      await expect(files.rowsWithoutButtonIn(filePath)).toHaveCount(0);
    });

    test(`adds ${filePath} with a button in its header`, async function ({ page, run, largePullRequest }) {
      const files = new PullRequestFilesPage(page, run, largePullRequest);
      await files.open("split");

      await files.showMoreButton.click();

      await expect(files.fileButton(filePath)).toHaveCount(1);
    });
  }
});

test.describe("Load diff", function () {
  test("is needed for the file over the line limit", async function ({ page, run, largePullRequest }) {
    const files = new PullRequestFilesPage(page, run, largePullRequest);

    await files.open("split");

    await expect(files.loadDiffButton(LONG_FILE)).toBeVisible();
    await expect(files.codeRowsIn(LONG_FILE)).toHaveCount(0);
  });

  test("brings rows that all get a button", async function ({ page, run, largePullRequest }) {
    const files = new PullRequestFilesPage(page, run, largePullRequest);
    await files.open("split");

    await files.loadDiffButton(LONG_FILE).click();

    await expect(files.codeRowsIn(LONG_FILE).first()).toBeAttached();
    await expect(files.rowsWithoutButtonIn(LONG_FILE)).toHaveCount(0);
  });

  test("keeps a single button in the file's header", async function ({ page, run, largePullRequest }) {
    const files = new PullRequestFilesPage(page, run, largePullRequest);
    await files.open("split");

    await files.loadDiffButton(LONG_FILE).click();

    await expect(files.codeRowsIn(LONG_FILE).first()).toBeAttached();
    await expect(files.fileButton(LONG_FILE)).toHaveCount(1);
  });
});

test.describe("a line question on loaded content", function () {
  test("about a row from Load diff names its file and line to the model", async function ({ page, run, largePullRequest, fakeApi }) {
    const files = new PullRequestFilesPage(page, run, largePullRequest);
    const panel = new AskPanelPage(page);
    const question = `Why minus one? (Load diff, ${test.info().project.name})`;
    await files.open("split");
    await files.loadDiffButton(LONG_FILE).click();
    await files.fileLineButton(LONG_FILE, LONG_FILE_LINE).click();

    await panel.ask(question);

    await expect(panel.lastAnswer).toHaveText(ANSWER);
    const requests = await fakeApi.requests();
    const asked = new AskedRequests();
    const request = asked.find(requests, question);
    if (request === undefined) {
      throw new Error("The fake Messages API never got the question");
    }

    const body = JSON.stringify(request.body);
    expect(body).toContain(`<file>${LONG_FILE}</file>`);
    expect(body).toContain(`<target>line ${LONG_FILE_LINE} of the new version of the file</target>`);
  });

  test("about a row from Show more gets its answer", async function ({ page, run, largePullRequest }) {
    const files = new PullRequestFilesPage(page, run, largePullRequest);
    const panel = new AskPanelPage(page);
    await files.open("split");
    await files.showMoreButton.click();
    await files.fileLineButton(TIMER, TIMER_LINE).click();

    await panel.ask("Why not a Date? (Show more)");

    await expect(panel.lastAnswer).toHaveText(ANSWER);
  });
});

test.describe("after loading, asking and resolving", function () {
  test.beforeEach(async function ({ page, run, largePullRequest }) {
    const files = new PullRequestFilesPage(page, run, largePullRequest);
    const panel = new AskPanelPage(page);
    await files.open("split");
    await files.showMoreButton.click();
    await files.loadDiffButton(LONG_FILE).click();
    await files.fileLineButton(LONG_FILE, LONG_FILE_LINE).click();
    await panel.ask("Why minus one? (resolve)");
    await expect(panel.lastAnswer).toHaveText(ANSWER);
    await expect(panel.sendButton).toBeEnabled();
    await expect(files.badge).toBeVisible();

    await panel.resolveButton.click();
  });

  test("leaves no thread in localStorage", async function ({ page, leftoverKeys }) {
    const panel = new AskPanelPage(page);
    await expect(panel.root).toBeHidden();

    expect(await leftoverKeys()).toEqual([]);
  });

  test("sent no write request to Forgejo", async function ({ page, forgejoWrites }) {
    const panel = new AskPanelPage(page);
    await expect(panel.root).toBeHidden();

    expect(forgejoWrites.writes).toEqual([]);
  });

  test("leaves the PR without comments and reviews", async function ({ page, run, largePullRequest, forgejoApi }) {
    const panel = new AskPanelPage(page);
    await expect(panel.root).toBeHidden();

    const comments = await forgejoApi.listIssueComments(run.repository, largePullRequest);
    const reviews = await forgejoApi.listReviews(run.repository, largePullRequest);
    expect({ comments, reviews }).toEqual({ comments: [], reviews: [] });
  });
});
