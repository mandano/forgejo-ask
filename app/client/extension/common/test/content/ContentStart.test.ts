import assert from "node:assert";
import { beforeEach, describe, it } from "node:test";
import AppContextLoader from "userscript/context/AppContextLoader";
import CreateAppRuntime from "userscript/test/context/CreateAppRuntime";
import WebStorage from "userscript/test/storage/WebStorage";
import ContentStart from "../../src/content/ContentStart";
import ExtensionMenu from "../../src/platform/ExtensionMenu";
import ExtensionPlatform from "../../src/platform/ExtensionPlatform";
import type SiteList from "../../src/sites/SiteList";
import Messages from "../browser/Messages";
import OpenTransport from "../relay/OpenTransport";
import CreateSiteList from "../sites/CreateSiteList";
import SiteStore from "../sites/SiteStore";

describe("ContentStart", function () {
  const threadKey = "forgejo-ask:spike/demo:1:src/a.ts:right3";
  let values: SiteStore;
  let sites: SiteList;
  let messages: Messages;
  let localStorage: WebStorage;

  beforeEach(function () {
    values = new SiteStore();
    sites = new CreateSiteList().run([], values);
    messages = new Messages();
    localStorage = new WebStorage();
    localStorage.setItem(threadKey, "{}");
  });

  function start(): void {
    const platform = new ExtensionPlatform(values, new OpenTransport(), new ExtensionMenu(messages));
    const runtime = new CreateAppRuntime().run({ platform, localStorage });
    const context = new AppContextLoader(runtime).load();
    new ContentStart(runtime.origin, sites, context).run();
  }

  /** Only a started page answers the toolbar menu. */
  function isStarted(): boolean {
    return messages.deliver("open-threads") === true;
  }

  it("starts on an added site", function () {
    sites.add(CreateAppRuntime.ORIGIN);

    start();

    assert.strictEqual(isStarted(), true);
  });

  it("doesn't start on another port of an added site's host", function () {
    sites.add("http://localhost:9999");

    start();

    assert.strictEqual(isStarted(), false);
  });

  it("leaves the storage of another port alone", function () {
    sites.add("http://localhost:9999");

    start();

    assert.strictEqual(localStorage.getItem(threadKey), "{}");
  });

  it("doesn't start on a removed site", function () {
    sites.add(CreateAppRuntime.ORIGIN);
    sites.remove(CreateAppRuntime.ORIGIN);

    start();

    assert.strictEqual(isStarted(), false);
  });

  it("deletes the threads of a removed site", function () {
    sites.add(CreateAppRuntime.ORIGIN);
    sites.remove(CreateAppRuntime.ORIGIN);

    start();

    assert.strictEqual(localStorage.getItem(threadKey), null);
  });

  it("notes that a removed site's threads are deleted", function () {
    sites.add(CreateAppRuntime.ORIGIN);
    sites.remove(CreateAppRuntime.ORIGIN);

    start();

    assert.deepStrictEqual(sites.leaving, []);
  });

  it("keeps the threads of a site that was removed and added again", function () {
    sites.add(CreateAppRuntime.ORIGIN);
    sites.remove(CreateAppRuntime.ORIGIN);
    sites.add(CreateAppRuntime.ORIGIN);

    start();

    assert.strictEqual(localStorage.getItem(threadKey), "{}");
  });
});
