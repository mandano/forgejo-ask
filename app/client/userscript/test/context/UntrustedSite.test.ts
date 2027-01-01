import assert from "node:assert";
import { beforeEach, describe, it } from "node:test";
import type AppContext from "../../src/context/AppContext";
import AppContextLoader from "../../src/context/AppContextLoader";
import GmPlatform from "../../src/gm/GmPlatform";
import ResolveQueue from "../../src/threads/ResolveQueue";
import AskButtons from "../../src/ui/AskButtons";
import ButtonLocker from "../../src/ui/ButtonLocker";
import LockedBadge from "../../src/ui/LockedBadge";
import ThreadBadge from "../../src/ui/ThreadBadge";
import CreateDiffPage from "../forgejo/CreateDiffPage";
import Gm from "../gm/Gm";
import WebStorage from "../storage/WebStorage";
import CreateOpenThreadsList from "../threads/CreateOpenThreadsList";
import Timer from "../timing/Timer";
import DispatchClick from "../ui/DispatchClick";
import CreateAppRuntime from "./CreateAppRuntime";
import CreatePageContext from "./CreatePageContext";
import Fetch from "./Fetch";

// The whole script on a PR page of a site that isn't trusted.
describe("AppContext on an untrusted site", function () {
  const LOCKED = `.${ButtonLocker.LOCKED_CLASS}`;
  let document: Document;
  let fetch: Fetch;
  let localStorage: WebStorage;
  let context: AppContext;

  beforeEach(function () {
    document = new CreateDiffPage().run();
    fetch = new Fetch();
    localStorage = new WebStorage();
    // A manager without stored values, so no site is trusted.
    const gm = new Gm().api();
    const platform = new GmPlatform(gm, "http:", (input) => fetch.run(input), new Timer());
    const runtime = new CreateAppRuntime().run({
      document,
      pathname: CreatePageContext.PR_PATH,
      localStorage,
      fetch: (input) => fetch.run(input),
      platform,
    });
    context = new AppContextLoader(runtime).load();
    context.storage.settings.save({ backendUrl: "http://127.0.0.1:8787", secret: "s3cret" });
  });

  function settled(): Promise<void> {
    return new Promise((resolve) => setImmediate(resolve));
  }

  function trust(): void {
    const page = context.page;
    if (page === undefined) {
      throw new Error("the fixture should give a page context");
    }

    page.startup.locked.gate.onTrust();
  }

  it("greys out every button", function () {
    context.start();

    const buttons = document.querySelectorAll(`.${AskButtons.BUTTON_CLASS}`).length;
    assert.ok(buttons > 0 && document.querySelectorAll(LOCKED).length === buttons);
  });

  it("shows the red badge", function () {
    context.start();

    assert.strictEqual(document.querySelectorAll(`.${LockedBadge.LOCKED_CLASS}`).length, 1);
  });

  it("sends nothing, not even a queued resolve", async function () {
    localStorage.setItem(`${ResolveQueue.NAMESPACE}session-1`, "");

    context.start();
    await settled();

    assert.deepStrictEqual(fetch.urls, []);
  });

  it("opens the trust dialog from a grey button", function () {
    context.start();
    const button = document.querySelector(LOCKED);
    if (button === null) {
      assert.fail("there should be a grey button");
    }

    new DispatchClick().run(button);

    assert.strictEqual(context.page === undefined ? false : context.page.startup.locked.dialog.isOpen, true);
  });

  it("activates the buttons on Trust", function () {
    context.start();

    trust();

    const buttons = document.querySelectorAll(`.${AskButtons.BUTTON_CLASS}`).length;
    assert.ok(buttons > 0 && document.querySelectorAll(LOCKED).length === 0);
  });

  it("asks the backend for its capabilities on Trust", async function () {
    context.start();

    trust();
    await settled();

    assert.ok(fetch.urls.some((url) => url.includes("/v1/repos/spike/demo/capabilities?")));
  });

  it("opens the panel of the clicked button on Trust", function () {
    context.start();
    const button = document.querySelector(LOCKED);
    if (button === null) {
      assert.fail("there should be a grey button");
    }
    new DispatchClick().run(button);

    trust();

    assert.strictEqual(document.querySelectorAll(".forgejo-ask-panel:not([hidden])").length, 1);
  });

  it("adds nothing to the page of a switched-off site", function () {
    context.storage.siteTrust.switchOff();
    const before = document.querySelectorAll("*").length;

    context.start();

    assert.strictEqual(document.querySelectorAll("*").length, before);
  });

  it("deletes the threads once the trust was removed", function () {
    localStorage.setItem(CreateOpenThreadsList.PR_KEY, "text of a conversation");
    context.storage.siteTrust.untrust(CreateAppRuntime.ORIGIN);

    context.start();

    assert.strictEqual(localStorage.getItem(CreateOpenThreadsList.PR_KEY), null);
  });

  it("shows no thread badge", function () {
    context.start();

    assert.strictEqual(document.querySelectorAll(`.${ThreadBadge.ROOT_CLASS}:not(.${LockedBadge.LOCKED_CLASS})`).length, 0);
  });
});
