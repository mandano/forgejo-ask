import type { Request, Response, Route } from "@playwright/test";
import FakeAnswer from "../src/model/FakeAnswer";
import { expect, test } from "./e2eTest";
import AskPanelPage from "./pages/AskPanelPage";
import PullRequestFilesPage from "./pages/PullRequestFilesPage";
import SettingsPopupPage from "./pages/SettingsPopupPage";
import StoredThreadsPage from "./pages/StoredThreadsPage";

// What the page does when the backend can't be reached or refuses a request.
// "Down" is a route that refuses the connection, since the backend serves every spec of the run.
// Line 3 on the new side is the fixture's added `const trimmed = name.trim();`.
const LINE = 3;
const ANSWER = new FakeAnswer().text;
// Any UUID: the backend answers 204 for a session it doesn't know, so the retry can complete.
const SESSION_ID = "6f1c2a7e-3b8d-4e51-9a0c-2d7f4b9e1c35";
const SECRET_HEADER = "x-forgejo-ask-secret";

test.describe("a question while the backend is down", function () {
  const question = "Why trim the name? (backend down)";

  test.beforeEach(async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);
    const panel = new AskPanelPage(page);
    await page.route(`${run.backendUrl}/v1/questions`, async function (route: Route) {
      await route.abort("connectionrefused");
    });
    await files.open("split");
    await files.lineButton(LINE).click();

    await panel.ask(question);
  });

  test("shows that the backend can't be reached", async function ({ page, run }) {
    const panel = new AskPanelPage(page);

    await expect(panel.status).toContainText(`Could not reach the backend at ${run.backendUrl}`);
  });

  test("gives the question back to the input", async function ({ page }) {
    const panel = new AskPanelPage(page);
    await expect(panel.status).toBeVisible();

    await expect(panel.input).toHaveValue(question);
  });

  test("lets the question be asked again", async function ({ page }) {
    const panel = new AskPanelPage(page);

    await expect(panel.status).toBeVisible();
    await expect(panel.sendButton).toBeEnabled();
  });

  test("stores no thread and marks no line", async function ({ page, run, pullRequest, leftoverKeys }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);
    const panel = new AskPanelPage(page);
    await expect(panel.status).toBeVisible();

    await expect(files.lineButton(LINE)).not.toHaveClass(/forgejo-ask-has-thread/);
    expect(await leftoverKeys()).toEqual([]);
  });

  test("gets the answer once the backend is back", async function ({ page, run }) {
    const panel = new AskPanelPage(page);
    await expect(panel.status).toBeVisible();
    await page.unroute(`${run.backendUrl}/v1/questions`);

    await panel.sendButton.click();

    await expect(panel.lastAnswer).toHaveText(ANSWER);
    await expect(panel.status).toBeHidden();
    // The text is complete before the stream ends; closing the page earlier would abort it.
    await expect(panel.sendButton).toBeEnabled();
  });
});

test.describe("a question the backend refuses", function () {
  test("tells that the secret was rejected", async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);
    const panel = new AskPanelPage(page);
    // The page sends the run's secret; the route swaps it, so the real backend answers 401.
    await page.route(`${run.backendUrl}/v1/questions`, async function (route: Route) {
      const headers = { ...route.request().headers(), [SECRET_HEADER]: "not-the-secret" };
      await route.continue({ headers });
    });
    await files.open("split");
    await files.lineButton(LINE).click();

    await panel.ask("Why trim the name? (wrong secret)");

    await expect(panel.status).toContainText("The backend rejected the secret");
  });
});

test.describe("the settings while the backend refuses the secret", function () {
  test.beforeEach(async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);
    const popup = new SettingsPopupPage(page);
    // As above: the swapped secret makes the real backend answer 401 to what the popup asks it.
    await page.route(`${run.backendUrl}/v1/repos/**`, async function (route: Route) {
      const headers = { ...route.request().headers(), [SECRET_HEADER]: "not-the-secret" };
      await route.continue({ headers });
    });
    await files.open("split");

    await popup.open();
  });

  test("tells that the secret was rejected, not that the backend is down", async function ({ page }) {
    const popup = new SettingsPopupPage(page);

    await expect(popup.host).toContainText("The backend rejected the secret, so its local clones are unknown.");
  });

  test("names the rejected secret in the unset mode", async function ({ page }) {
    const popup = new SettingsPopupPage(page);

    await expect(popup.host.locator("option", { hasText: "default (secret rejected)" }).first()).toBeAttached();
  });
});

test.describe("resolving while the backend is down", function () {
  // The question is asked in `diff` mode, which has no sessions, so the stored thread is given one,
  // as an agent mode's first answer would. Resolving it then has a backend session to delete.
  test.beforeEach(async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);
    const panel = new AskPanelPage(page);
    const stored = new StoredThreadsPage(page);
    await files.open("split");
    await files.lineButton(LINE).click();
    await panel.ask("Why trim the name? (resolve while down)");
    await expect(panel.lastAnswer).toHaveText(ANSWER);
    await expect(panel.sendButton).toBeEnabled();
    await stored.attachSession(SESSION_ID);
    await files.reload();
    await page.route(`${run.backendUrl}/v1/sessions/**`, async function (route: Route) {
      await route.abort("connectionrefused");
    });
    await files.lineButton(LINE).click();
    await expect(panel.lastAnswer).toHaveText(ANSWER);
    const failed = page.waitForEvent("requestfailed", function (request: Request) {
      return request.method() === "DELETE";
    });

    await panel.resolveButton.click();

    await failed;
  });

  test("deletes the thread from the page", async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);

    await expect(files.lineButton(LINE)).not.toHaveClass(/forgejo-ask-has-thread/);
    await expect(files.badge).toBeHidden();
  });

  test("keeps the session in the resolve queue", async function ({ page }) {
    const stored = new StoredThreadsPage(page);

    expect(await stored.queuedSessions()).toEqual([SESSION_ID]);
  });

  test("sends the queued session on the next load", async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);
    await page.unroute(`${run.backendUrl}/v1/sessions/**`);
    const deleted = page.waitForResponse(function (response: Response) {
      return response.request().method() === "DELETE" && response.url() === `${run.backendUrl}/v1/sessions/${SESSION_ID}`;
    });

    await files.reload();

    const response = await deleted;
    expect(response.status()).toBe(204);
  });

  test("leaves no key once the backend confirmed", async function ({ page, run, pullRequest, leftoverKeys }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);
    const stored = new StoredThreadsPage(page);
    await page.unroute(`${run.backendUrl}/v1/sessions/**`);

    await files.reload();

    await expect.poll(function () {
      return stored.queuedSessions();
    }).toEqual([]);
    expect(await leftoverKeys()).toEqual([]);
  });

  test("keeps the session queued while the backend stays down", async function ({ page, run, pullRequest }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);
    const stored = new StoredThreadsPage(page);
    const failed = page.waitForEvent("requestfailed", function (request: Request) {
      return request.method() === "DELETE";
    });

    await files.reload();

    await failed;
    expect(await stored.queuedSessions()).toEqual([SESSION_ID]);
  });

  test("sent no write request to Forgejo", async function ({ page, run, pullRequest, forgejoWrites }) {
    const files = new PullRequestFilesPage(page, run, pullRequest);
    await page.unroute(`${run.backendUrl}/v1/sessions/**`);
    await files.reload();

    expect(forgejoWrites.writes).toEqual([]);
  });
});
