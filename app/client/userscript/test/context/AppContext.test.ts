import assert from "node:assert";
import { describe, it } from "node:test";
import type AppContext from "../../src/context/AppContext";
import AppContextLoader from "../../src/context/AppContextLoader";
import type AppRuntime from "../../src/context/AppRuntime";
import GmMenu from "../../src/gm/GmMenu";
import GmPlatform from "../../src/gm/GmPlatform";
import ResolveQueue from "../../src/threads/ResolveQueue";
import SiteTrust from "../../src/trust/SiteTrust";
import CreateDiffPage from "../forgejo/CreateDiffPage";
import Gm from "../gm/Gm";
import WebStorage from "../storage/WebStorage";
import Timer from "../timing/Timer";
import CreateAppRuntime from "./CreateAppRuntime";
import Fetch from "./Fetch";

// Contexts hold linkedom nodes: assert on comparisons, never on the objects (a failing diff can run out of memory).
describe("AppContext", function () {
  const createRuntime = new CreateAppRuntime();

  function load(overrides: Partial<AppRuntime> = {}): AppContext {
    const runtime = createRuntime.run(overrides);
    const loader = new AppContextLoader(runtime);
    return loader.load();
  }

  function settled(): Promise<void> {
    return new Promise((resolve) => setImmediate(resolve));
  }

  it("shares one storage context", function () {
    const context = load();

    assert.ok(context.storage === context.storage);
  });

  it("shares one backend context", function () {
    const context = load();

    assert.ok(context.backend === context.backend);
  });

  it("shares one settings UI context", function () {
    const context = load();

    assert.ok(context.settingsUi === context.settingsUi);
  });

  it("shares one repo context", function () {
    const context = load({ pathname: "/spike/demo/pulls/1/files" });

    assert.ok(context.repo === context.repo);
  });

  it("shares one page context", function () {
    const document = new CreateDiffPage().run();
    const context = load({ document, pathname: "/spike/demo/pulls/1/files" });

    assert.ok(context.page === context.page);
  });

  it("registers the settings and open threads menu commands", function () {
    const gm = new Gm();
    const platform = new GmPlatform(gm.api(), new Timer());
    const context = load({ platform });

    context.start();

    const names = gm.commands.map((command) => command.name);
    assert.deepStrictEqual(names, [GmMenu.SETTINGS_COMMAND, GmMenu.OPEN_THREADS_COMMAND]);
  });

  it("opens the open threads popup from its menu command", function () {
    const gm = new Gm();
    const platform = new GmPlatform(gm.api(), new Timer());
    const context = load({ platform });
    context.start();
    const command = gm.commands.find((entry) => entry.name === GmMenu.OPEN_THREADS_COMMAND);
    if (command === undefined) {
      assert.fail("the open threads command should be registered");
    }

    command.onClick();

    assert.strictEqual(context.settingsUi.openThreads.isOpen, true);
  });

  it("sends the queued resolves to the backend", async function () {
    const localStorage = new WebStorage();
    localStorage.setItem(`${ResolveQueue.NAMESPACE}session-1`, "");
    const gm = new Gm();
    gm.values.set(SiteTrust.TRUSTED_KEY, JSON.stringify([CreateAppRuntime.ORIGIN]));
    const platform = new GmPlatform(gm.api(), new Timer());
    const context = load({ localStorage, platform });
    context.storage.settings.save({ backendUrl: "http://127.0.0.1:8787", secret: "s3cret" });

    context.start();
    await settled();

    assert.strictEqual(gm.xhr.sent().url, "http://127.0.0.1:8787/v1/sessions/session-1");
  });

  it("keeps the backend's requests away from the page's fetch, which the page can replace", async function () {
    const localStorage = new WebStorage();
    localStorage.setItem(`${ResolveQueue.NAMESPACE}session-1`, "");
    const fetch = new Fetch();
    const context = load({ localStorage, fetch: (input) => fetch.run(input) });
    context.storage.settings.save({ backendUrl: "http://127.0.0.1:8787", secret: "s3cret" });

    context.start();
    await settled();

    assert.deepStrictEqual(fetch.urls, []);
  });

  it("adds no styles outside a repository", function () {
    const context = load();

    context.start();

    assert.strictEqual(context.runtime.document.querySelectorAll("style").length, 0);
  });

  it("adds the styles on a PR's files page", function () {
    const document = new CreateDiffPage().run();
    const context = load({ document, pathname: "/spike/demo/pulls/1/files" });

    context.start();

    assert.strictEqual(document.querySelectorAll("style").length, 1);
  });
});
