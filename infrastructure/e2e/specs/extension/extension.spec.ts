import AskedRequests from "../../src/model/AskedRequests";
import FakeAnswer from "../../src/model/FakeAnswer";
import BackendDataFolder from "../pages/BackendDataFolder";
import ExtensionScenario from "./ExtensionScenario";
import { expect, test } from "./extensionTest";

// The Chrome extension in the full Chromium, from an empty profile. The features it shares with the
// userscript have their own specs; these cover what is the extension's: its sites, its storage, its
// toolbar menu and the way to the backend through its service worker.
const ANSWER = new FakeAnswer().text;

test.describe("the Chrome extension before a site is added", function () {
  test("adds nothing to the Forgejo's pages", async function ({ page, run, pullRequest, options }) {
    await options.open();

    await page.goto(`${run.forgejoOrigin}/${run.user}/${run.repository}/pulls/${pullRequest}/files`, { waitUntil: "load" });

    expect(await options.registeredScripts()).toBe(0);
    await expect(page.locator("[class*='forgejo-ask']")).toHaveCount(0);
  });

  test("says in the toolbar menu that it isn't running on the page", async function ({ page, run, menu }) {
    await page.goto(run.forgejoOrigin, { waitUntil: "domcontentloaded" });

    await menu.choose("Settings");

    await expect(menu.hint).toContainText("Forgejo Ask isn't running on this page.");
  });

  test("fetches nothing through the relay while no backend address is stored", async function ({ run, options }) {
    await options.open();

    const answer = await options.relayAnswer(`${run.backendUrl}/v1/sessions/none`);

    expect(answer).toBe("error");
  });
});

test.describe("the Chrome extension on an added site", function () {
  // Longer than the suite's 60 s: every test starts a browser, and `checkout` starts Claude Code.
  test.describe.configure({ timeout: 120_000 });

  let scenario: ExtensionScenario;

  test.beforeEach(async function ({ page, run, pullRequest, options, settings }) {
    scenario = new ExtensionScenario(page, run, pullRequest);

    await scenario.setUp(options, settings);
  });

  test("keeps the settings in the extension's storage", async function ({ run, options }) {
    const stored = await options.stored();

    expect(stored).toMatchObject({ backendUrl: run.backendUrl, secret: run.secret });
  });

  test("keeps the settings out of the page's localStorage", async function ({ page, run }) {
    const values = await page.evaluate(function () {
      return JSON.stringify(localStorage);
    });

    expect(values).not.toContain(run.secret);
    expect(values).not.toContain(run.backendUrl);
  });

  test("fetches the backend's API through the relay", async function ({ run, options }) {
    const answer = await options.relayAnswer(`${run.backendUrl}/v1/sessions/none`);

    expect(answer).toBe("status");
  });

  test("doesn't fetch another service on this machine through the relay", async function ({ run, options }) {
    // The Forgejo is one: http on 127.0.0.1, on another port than the backend.
    const answer = await options.relayAnswer(`${run.forgejoOrigin}/`);

    expect(answer).toBe("error");
  });

  test("doesn't fetch a path of the backend outside its API through the relay", async function ({ run, options }) {
    const answer = await options.relayAnswer(`${run.backendUrl}/`);

    expect(answer).toBe("error");
  });

  test("streams the answer to a diff question into the panel", async function () {
    await scenario.panel.recordAnswerTexts();
    await scenario.openPanel();

    await scenario.ask("Why trim the name? (extension, streaming)");

    const texts = await scenario.panel.answerTexts();
    const partial = texts.filter(function (text) {
      return text.length < ANSWER.length && ANSWER.startsWith(text);
    });
    expect(partial.length).toBeGreaterThan(0);
  });

  test("sends the whole thread with a follow-up: 3 turns", async function ({ fakeApi }) {
    const followUp = "And the exclamation mark? (extension)";
    await scenario.openPanel();
    await scenario.ask("Why trim the name? (extension, follow-up)");

    await scenario.panel.ask(followUp);

    await expect(scenario.panel.answers).toHaveCount(2);
    await expect(scenario.panel.lastAnswer).toHaveText(ANSWER);
    const requests = await fakeApi.requests();
    const asked = new AskedRequests();
    const request = asked.find(requests, followUp);
    if (request === undefined) {
      throw new Error("The fake Messages API never got the follow-up");
    }

    expect(asked.turnCount(request)).toBe(3);
  });

  test("answers a checkout question and leaves nothing behind once resolved", async function ({
    run,
    pullRequest,
    leftoverKeys,
    forgejoWrites,
    forgejoApi,
  }) {
    const data = new BackendDataFolder(run.backendDataDir);
    await scenario.openPanel();
    await scenario.panel.modeSelect.selectOption("checkout");
    await scenario.ask("Why trim the name? (extension, checkout)");
    await expect(scenario.panel.toolSummary).toHaveText("3 tool calls, 1 denied");
    expect(data.entries()).not.toEqual([]);

    await scenario.panel.resolveButton.click();

    await expect(scenario.panel.root).toBeHidden();
    // The service worker sends the delete, so the page has no response to wait for.
    await expect.poll(() => data.entries()).toEqual([]);
    await expect.poll(() => leftoverKeys()).toEqual([]);
    expect(forgejoWrites.writes).toEqual([]);
    const comments = await forgejoApi.listIssueComments(run.repository, pullRequest);
    const reviews = await forgejoApi.listReviews(run.repository, pullRequest);
    expect({ comments, reviews }).toEqual({ comments: [], reviews: [] });
  });

  test("opens the list of open threads from the toolbar menu", async function ({ page, menu }) {
    await menu.choose("Open threads");

    await expect(page.locator(".forgejo-ask-threads-host")).toBeAttached();
  });

  test("deletes a removed site's threads on the next visit and stops running there", async function ({ page, run, options, leftoverKeys }) {
    await scenario.openPanel();
    await scenario.ask("Why trim the name? (extension, removed site)");
    expect(await leftoverKeys()).not.toEqual([]);
    await options.removeSite(run.forgejoOrigin);

    await page.reload({ waitUntil: "load" });

    await expect.poll(() => leftoverKeys()).toEqual([]);
    await expect.poll(() => options.registeredScripts()).toBe(0);
    await expect(scenario.files.badge).toHaveCount(0);
  });
});
