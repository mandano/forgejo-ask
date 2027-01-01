import FakeAnswer from "../src/model/FakeAnswer";
import { expect, test } from "./e2eTest";
import AskPanelPage from "./pages/AskPanelPage";
import PullRequestFilesPage from "./pages/PullRequestFilesPage";

// "Show request" under a question, compared with what the browser
// really sent. Line 3 on the new side is the fixture's added `const trimmed = name.trim();`.
const LINE = 3;
const QUESTION = "Why trim the name? (show request)";
const ANSWER = new FakeAnswer().text;

test.describe("the request of a question", function () {
  let sentBody: string | null = null;

  test.beforeEach(async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);
    const panel = new AskPanelPage(page);
    await files.open("split");
    await files.lineButton(LINE).click();
    const sending = page.waitForRequest(`${run.backendUrl}/v1/questions`);

    await panel.ask(QUESTION);

    const sent = await sending;
    sentBody = sent.postData();
    await expect(panel.lastAnswer).toContainText(ANSWER);
    await expect(panel.sendButton).toBeEnabled();
  });

  test("is collapsed at first", async function ({ page }) {
    const panel = new AskPanelPage(page);

    await expect(panel.requestSummary).toHaveText("Show request");
    await expect(panel.requestText).toBeHidden();
  });

  test("shows exactly the body that was sent, without the secret", async function ({ page, run }) {
    const panel = new AskPanelPage(page);

    await panel.requestSummary.click();

    await expect(panel.requestText).toContainText(QUESTION);
    const shown = await panel.requestText.innerText();
    const [head, body] = [shown.slice(0, shown.indexOf("\n\n")), shown.slice(shown.indexOf("\n\n") + 2)];
    expect(head).toBe(`POST ${run.backendUrl}/v1/questions\nContent-Type: application/json\nx-forgejo-ask-secret: (hidden)`);
    expect(JSON.stringify(JSON.parse(body))).toBe(sentBody);
    expect(shown).not.toContain(run.secret);
  });

  test("is gone once the panel was closed", async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);
    const panel = new AskPanelPage(page);

    await panel.input.press("Escape");
    await expect(panel.root).toBeHidden();
    await files.lineButton(LINE).click();

    await expect(panel.lastAnswer).toContainText(ANSWER);
    await expect(panel.requestSummary).toHaveCount(0);
  });

  test("is not stored with the thread", async function ({ page }) {
    const stored = await page.evaluate(function () {
      return Object.values(localStorage).join("\n");
    });

    expect(stored).toContain(QUESTION);
    expect(stored).not.toContain("/v1/questions");
    expect(stored).not.toContain('"diffTrimmed"');
  });

  test("leaves nothing behind once resolved, and nothing on Forgejo", async function ({ page, run, pullRequest, leftoverKeys, forgejoWrites, forgejoApi }) {
    const panel = new AskPanelPage(page);
    await panel.requestSummary.click();

    await panel.resolveButton.click();

    await expect(panel.root).toBeHidden();
    await expect(panel.requestText).toHaveCount(0);
    expect(await leftoverKeys()).toEqual([]);
    expect(forgejoWrites.writes).toEqual([]);
    const comments = await forgejoApi.listIssueComments(run.repository, pullRequest);
    const reviews = await forgejoApi.listReviews(run.repository, pullRequest);
    expect({ comments, reviews }).toEqual({ comments: [], reviews: [] });
  });
});
