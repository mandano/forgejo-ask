import AskedRequests from "../src/model/AskedRequests";
import AnchoringScenario from "./AnchoringScenario";
import { expect, test } from "./e2eTest";

// Threads follow their line by content after a force-push, or become orphans when it's gone, and
// come back when the push is undone. Every test
// force-pushes its project's own PR and starts by pushing the first version back. That relies on
// the single worker of playwright.config.ts: two tests in parallel would push over each other.
const { KEPT_LINE, MOVED_LINE, GONE_LINE, ANSWER } = AnchoringScenario;

test.describe("threads after a force-push", function () {
  test.beforeEach(async function ({ page, run, anchoringPullRequest, pushHead }) {
    const scenario = new AnchoringScenario(page, run, anchoringPullRequest, pushHead);
    await scenario.askAboutBothLines("force-push");

    await scenario.showSecondVersion();
  });

  test("a thread moves to its line's new number", async function ({ page, run, anchoringPullRequest, pushHead }) {
    const scenario = new AnchoringScenario(page, run, anchoringPullRequest, pushHead);

    await expect(scenario.files.lineButton(MOVED_LINE)).toHaveClass(/forgejo-ask-has-thread/);
  });

  test("the moved thread keeps its question and answer", async function ({ page, run, anchoringPullRequest, pushHead }) {
    const scenario = new AnchoringScenario(page, run, anchoringPullRequest, pushHead);

    await scenario.openMovedThread();

    await expect(scenario.panel.root).toContainText("Why count up by one? (force-push)");
    await expect(scenario.panel.lastAnswer).toHaveText(ANSWER);
  });

  test("no other line is marked", async function ({ page, run, anchoringPullRequest, pushHead }) {
    const scenario = new AnchoringScenario(page, run, anchoringPullRequest, pushHead);
    await expect(scenario.files.lineButton(MOVED_LINE)).toHaveClass(/forgejo-ask-has-thread/);

    await expect(page.locator(".forgejo-ask-button.forgejo-ask-has-thread")).toHaveCount(1);
  });

  test("the badge still counts both threads", async function ({ page, run, anchoringPullRequest, pushHead }) {
    const scenario = new AnchoringScenario(page, run, anchoringPullRequest, pushHead);

    await expect(scenario.files.badge).toHaveText("Ask: 2 open threads");
  });

  test("the badge lists the thread whose line is gone under Orphaned", async function ({ page, run, anchoringPullRequest, pushHead }) {
    const scenario = new AnchoringScenario(page, run, anchoringPullRequest, pushHead);

    await scenario.files.badge.click();

    await expect(scenario.files.orphanedHeading).toHaveText("Orphaned: line not found");
    await expect(scenario.files.orphanedEntries).toHaveCount(1);
  });

  test("the orphan's panel says its line is no longer in the diff", async function ({ page, run, anchoringPullRequest, pushHead }) {
    const scenario = new AnchoringScenario(page, run, anchoringPullRequest, pushHead);

    await scenario.openOrphan();

    await expect(scenario.panel.title).toContainText("line no longer in the diff");
    await expect(scenario.panel.root).toContainText("Why reset to zero? (force-push)");
  });

  test("the orphan can't be promoted to a comment", async function ({ page, run, anchoringPullRequest, pushHead }) {
    const scenario = new AnchoringScenario(page, run, anchoringPullRequest, pushHead);

    await scenario.openOrphan();

    await expect(scenario.panel.lastAnswer).toHaveText(ANSWER);
    await expect(scenario.panel.promoteButton).toBeHidden();
  });

  test("the orphan's follow-up asks about the whole file", async function ({ page, run, anchoringPullRequest, pushHead, fakeApi }) {
    const scenario = new AnchoringScenario(page, run, anchoringPullRequest, pushHead);
    const followUp = `Where did reset go? (${test.info().project.name})`;
    await scenario.openOrphan();

    await scenario.panel.ask(followUp);

    await expect(scenario.panel.answers).toHaveCount(2);
    await expect(scenario.panel.lastAnswer).toHaveText(ANSWER);
    const requests = await fakeApi.requests();
    const asked = new AskedRequests();
    const request = asked.find(requests, followUp);
    if (request === undefined) {
      throw new Error("The fake Messages API never got the follow-up");
    }

    const body = JSON.stringify(request.body);
    expect(body).toContain("<file>src/Counter.ts</file>");
    expect(body).toContain("<target>the whole file</target>");
  });

  test("the orphan's follow-up sees the new version of the file", async function ({ page, run, anchoringPullRequest, pushHead, fakeApi }) {
    const scenario = new AnchoringScenario(page, run, anchoringPullRequest, pushHead);
    const followUp = `Which version is this? (${test.info().project.name})`;
    await scenario.openOrphan();

    await scenario.panel.ask(followUp);

    await expect(scenario.panel.answers).toHaveCount(2);
    const requests = await fakeApi.requests();
    const asked = new AskedRequests();
    const request = asked.find(requests, followUp);
    if (request === undefined) {
      throw new Error("The fake Messages API never got the follow-up");
    }

    expect(JSON.stringify(request.body)).toContain("Counts up from zero.");
  });
});

test.describe("threads after the force-push is undone", function () {
  test.beforeEach(async function ({ page, run, anchoringPullRequest, pushHead }) {
    const scenario = new AnchoringScenario(page, run, anchoringPullRequest, pushHead);
    await scenario.askAboutBothLines("undone");
    await scenario.showSecondVersion();
    await expect(scenario.files.lineButton(MOVED_LINE)).toHaveClass(/forgejo-ask-has-thread/);

    await scenario.showFirstVersion();
  });

  test("the moved thread is back on its first line", async function ({ page, run, anchoringPullRequest, pushHead }) {
    const scenario = new AnchoringScenario(page, run, anchoringPullRequest, pushHead);

    await expect(scenario.files.lineButton(KEPT_LINE)).toHaveClass(/forgejo-ask-has-thread/);
  });

  test("the orphan is back on its line", async function ({ page, run, anchoringPullRequest, pushHead }) {
    const scenario = new AnchoringScenario(page, run, anchoringPullRequest, pushHead);

    await expect(scenario.files.lineButton(GONE_LINE)).toHaveClass(/forgejo-ask-has-thread/);
  });

  test("the badge lists no orphan", async function ({ page, run, anchoringPullRequest, pushHead }) {
    const scenario = new AnchoringScenario(page, run, anchoringPullRequest, pushHead);
    await expect(scenario.files.lineButton(GONE_LINE)).toHaveClass(/forgejo-ask-has-thread/);

    await scenario.files.badge.click();

    await expect(scenario.files.orphanedHeading).toHaveCount(0);
  });
});

test.describe("resolving a moved thread and an orphan", function () {
  test.beforeEach(async function ({ page, run, anchoringPullRequest, pushHead }) {
    const scenario = new AnchoringScenario(page, run, anchoringPullRequest, pushHead);
    await scenario.askAboutBothLines("resolve");
    await scenario.showSecondVersion();
    await scenario.openMovedThread();
    await expect(scenario.panel.lastAnswer).toHaveText(ANSWER);
    await scenario.panel.resolveButton.click();
    await expect(scenario.files.badge).toHaveText("Ask: 1 open thread");
    await scenario.openOrphan();
    await expect(scenario.panel.lastAnswer).toHaveText(ANSWER);

    await scenario.panel.resolveButton.click();
  });

  test("hides the badge", async function ({ page, run, anchoringPullRequest, pushHead }) {
    const scenario = new AnchoringScenario(page, run, anchoringPullRequest, pushHead);

    await expect(scenario.files.badge).toBeHidden();
  });

  test("leaves no thread in localStorage", async function ({ page, run, anchoringPullRequest, pushHead, leftoverKeys }) {
    const scenario = new AnchoringScenario(page, run, anchoringPullRequest, pushHead);
    await expect(scenario.files.badge).toBeHidden();

    expect(await leftoverKeys()).toEqual([]);
  });

  test("sent no write request to Forgejo, from asking to resolving", async function ({ page, run, anchoringPullRequest, pushHead, forgejoWrites }) {
    const scenario = new AnchoringScenario(page, run, anchoringPullRequest, pushHead);
    await expect(scenario.files.badge).toBeHidden();

    expect(forgejoWrites.writes).toEqual([]);
  });

  test("leaves the PR without comments and reviews", async function ({ page, run, anchoringPullRequest, pushHead, forgejoApi }) {
    const scenario = new AnchoringScenario(page, run, anchoringPullRequest, pushHead);
    await expect(scenario.files.badge).toBeHidden();

    const comments = await forgejoApi.listIssueComments(run.repository, anchoringPullRequest.number);
    const reviews = await forgejoApi.listReviews(run.repository, anchoringPullRequest.number);
    expect({ comments, reviews }).toEqual({ comments: [], reviews: [] });
  });
});
