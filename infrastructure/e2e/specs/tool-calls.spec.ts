import type { Route } from "@playwright/test";
import FakeAnswer from "../src/model/FakeAnswer";
import { expect, test } from "./e2eTest";
import AskPanelPage from "./pages/AskPanelPage";
import PullRequestFilesPage from "./pages/PullRequestFilesPage";

// The agent's tool calls above an answer. These
// questions are asked in `diff` mode, which has no agent, so a route puts the tool events into the
// backend's real stream. That allows any call, such as one with HTML in it; `checkout.spec.ts` covers
// real ones.
// Line 3 on the new side is the fixture's added `const trimmed = name.trim();`.
const LINE = 3;
const ANSWER = new FakeAnswer().text;
const FIRST_DELTA = 'data: {"type":"delta"';
const CALLS = [
  { name: "Read", target: "src/Greeter.ts" },
  { name: "Grep", target: "<b>greet</b>", within: "src" },
  { name: "Read", target: "../.env", denied: true },
];

test.describe("an answer with tool calls", function () {
  test.beforeEach(async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);
    const panel = new AskPanelPage(page);
    await page.route(`${run.backendUrl}/v1/questions`, async function (route: Route) {
      const response = await route.fetch();
      const stream = await response.text();
      const events = CALLS.map((call) => `data: ${JSON.stringify({ type: "tool", call })}\n\n`).join("");
      await route.fulfill({ response, body: stream.replace(FIRST_DELTA, `${events}${FIRST_DELTA}`) });
    });
    await files.open("split");
    await files.lineButton(LINE).click();

    await panel.ask("Why trim the name? (tool calls)");

    await expect(panel.lastAnswer).toContainText(ANSWER);
    await expect(panel.sendButton).toBeEnabled();
  });

  test("shows how many there were, collapsed", async function ({ page }) {
    const panel = new AskPanelPage(page);

    await expect(panel.toolSummary).toHaveText("3 tool calls, 1 denied");
    await expect(panel.toolCalls.first()).toBeHidden();
  });

  test("lists them once expanded", async function ({ page }) {
    const panel = new AskPanelPage(page);

    await panel.toolSummary.click();

    await expect(panel.toolCalls.first()).toBeVisible();
    await expect(panel.toolCalls).toHaveText(["Read src/Greeter.ts", "Grep <b>greet</b> in src", "denied: Read ../.env"]);
  });

  test("shows them again after a reload", async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);
    const panel = new AskPanelPage(page);

    await files.reload();
    await files.lineButton(LINE).click();

    await expect(panel.toolSummary).toHaveText("3 tool calls, 1 denied");
  });

  test("leaves nothing behind once resolved, and nothing on Forgejo", async function ({ page, run, pullRequest, leftoverKeys, forgejoWrites, forgejoApi }) {
    const panel = new AskPanelPage(page);

    await panel.resolveButton.click();

    await expect(panel.root).toBeHidden();
    await expect(panel.toolCalls).toHaveCount(0);
    expect(await leftoverKeys()).toEqual([]);
    expect(forgejoWrites.writes).toEqual([]);
    const comments = await forgejoApi.listIssueComments(run.repository, pullRequest);
    const reviews = await forgejoApi.listReviews(run.repository, pullRequest);
    expect({ comments, reviews }).toEqual({ comments: [], reviews: [] });
  });
});
