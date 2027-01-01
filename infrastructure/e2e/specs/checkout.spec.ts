import type { Request } from "@playwright/test";
import AskedToolResults from "../src/model/AskedToolResults";
import CheckoutScenario from "./CheckoutScenario";
import { expect, test } from "./e2eTest";
import AskPanelPage from "./pages/AskPanelPage";
import BackendDataFolder from "./pages/BackendDataFolder";

// A `checkout` question: the backend clones the PR head from the run's
// Forgejo and runs the real Claude Code on it. Only the model is fake: it asks for the tool calls of
// `FakeToolCalls` first, one of them outside the checkout, and answers once it has their results.
const QUESTION = "Why trim the name? (checkout)";

test.describe("a checkout question", function () {
  // Longer than the suite's 60 s: the clone and Claude Code's start come on top.
  test.describe.configure({ timeout: 120_000 });

  let sent: Request | undefined;

  test.beforeEach(async function ({ page, run, pullRequest }) {
    const scenario = new CheckoutScenario(page, run, pullRequest);

    sent = await scenario.ask(QUESTION);
  });

  // An open thread keeps its clone and session in the backend, which the last test would then find.
  test.afterEach(async function ({ page, run, pullRequest }) {
    const scenario = new CheckoutScenario(page, run, pullRequest);
    if (await scenario.panel.resolveButton.isVisible()) {
      await scenario.resolve();
    }
  });

  test("lists the agent's tool calls, with the one outside the checkout denied", async function ({ page }) {
    const panel = new AskPanelPage(page);

    await expect(panel.toolSummary).toHaveText("3 tool calls, 1 denied");
    await panel.toolSummary.click();

    await expect(panel.toolCalls).toHaveText(["Read src/Greeter.ts", "Grep trimmed in src", "denied: Read /etc/passwd"]);
  });

  test("gives the agent the PR head's files, and nothing of the denied one", async function ({ fakeApi }) {
    const requests = await fakeApi.requests();

    const results = new AskedToolResults().find(requests, QUESTION);

    expect(results).toHaveLength(3);
    const [read, grep, denied] = results;
    expect(read).toContain("const trimmed = name.trim();");
    expect(grep).toContain("const trimmed = name.trim();");
    expect(denied).toContain("Only files inside the checkout can be read.");
    expect(denied).not.toContain("root:");
  });

  test("shows the request the backend received", async function ({ page }) {
    const panel = new AskPanelPage(page);
    if (sent === undefined) {
      throw new Error("the question was not sent");
    }

    await panel.requestSummary.click();

    // The text is filled in once it has expanded, so reading it right after the click may find none.
    await expect(panel.requestText).toContainText(QUESTION);
    const shown = await panel.requestText.innerText();
    const body: unknown = JSON.parse(shown.slice(shown.indexOf("\n\n") + 2));
    expect(body).toEqual(sent.postDataJSON());
    expect(body).toMatchObject({ mode: "checkout", question: QUESTION });
  });

  test("leaves nothing behind once resolved, in the browser, the backend or on Forgejo", async function ({ page, run, pullRequest, leftoverKeys, forgejoWrites, forgejoApi }) {
    const scenario = new CheckoutScenario(page, run, pullRequest);
    const data = new BackendDataFolder(run.backendDataDir);
    expect(data.entries()).not.toEqual([]);

    const status = await scenario.resolve();

    expect(status).toBe(204);
    expect(data.entries()).toEqual([]);
    expect(await leftoverKeys()).toEqual([]);
    expect(forgejoWrites.writes).toEqual([]);
    const comments = await forgejoApi.listIssueComments(run.repository, pullRequest);
    const reviews = await forgejoApi.listReviews(run.repository, pullRequest);
    expect({ comments, reviews }).toEqual({ comments: [], reviews: [] });
  });
});
