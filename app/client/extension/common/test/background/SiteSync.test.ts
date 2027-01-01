import assert from "node:assert";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import SiteSync from "../../src/background/SiteSync";
import SiteList from "../../src/sites/SiteList";
import SiteListFactory from "../../src/sites/SiteListFactory";
import SitePatterns from "../../src/sites/SitePatterns";
import SitePermissions from "../../src/sites/SitePermissions";
import SiteScripts from "../../src/sites/SiteScripts";
import ExtensionValueStore from "../../src/storage/ExtensionValueStore";
import Lifecycle from "../browser/Lifecycle";
import Permissions from "../browser/Permissions";
import Scripting from "../browser/Scripting";
import StorageArea from "../browser/StorageArea";

describe("SiteSync", function () {
  const site = "https://codeberg.org";
  const key = SiteList.NAMESPACE + site;
  const patterns = new SitePatterns();
  const pages = patterns.pages(site);
  let area: StorageArea;
  let lifecycle: Lifecycle;
  let scripting: Scripting;
  let permissions: Permissions;
  let sync: SiteSync;

  beforeEach(function () {
    area = new StorageArea();
    lifecycle = new Lifecycle();
    scripting = new Scripting();
    permissions = new Permissions();
    const values = new ExtensionValueStore(area);
    const sites = new SiteListFactory().create(values);
    sync = new SiteSync(values, sites, new SiteScripts(scripting, patterns), new SitePermissions(permissions, patterns));
    sync.start(lifecycle, area);
  });

  afterEach(function () {
    mock.restoreAll();
  });

  /** Another part of the extension changes the site's state. */
  async function write(state: string | undefined): Promise<void> {
    await (state === undefined ? area.remove(key) : area.set({ [key]: state }));
    area.deliver();
    await sync.settled();
  }

  it("registers the script when a site is added", async function () {
    await write("added");

    assert.deepStrictEqual(scripting.matches(), pages);
  });

  it("registers the script again after an update, which drops it", async function () {
    area.values.set(key, "added");

    lifecycle.onInstalled.fire();
    await sync.settled();

    assert.deepStrictEqual(scripting.matches(), pages);
  });

  it("registers the script when the browser starts", async function () {
    area.values.set(key, "added");

    lifecycle.onStartup.fire();
    await sync.settled();

    assert.deepStrictEqual(scripting.matches(), pages);
  });

  it("keeps the script on a removed site until its threads are deleted", async function () {
    await write("added");

    await write("leaving");

    assert.deepStrictEqual(scripting.matches(), pages);
  });

  it("keeps the permission of a removed site until its threads are deleted", async function () {
    permissions.granted.add("https://codeberg.org/*");

    await write("leaving");

    assert.ok(permissions.granted.has("https://codeberg.org/*"));
  });

  it("takes the script away once the threads are deleted", async function () {
    await write("leaving");

    await write(undefined);

    assert.deepStrictEqual(scripting.matches(), []);
  });

  it("gives the permission back once the threads are deleted", async function () {
    permissions.granted.add("https://codeberg.org/*");
    await write("leaving");

    await write(undefined);

    assert.strictEqual(permissions.granted.has("https://codeberg.org/*"), false);
  });

  it("ignores changes to other settings", async function () {
    area.values.set(key, "added");
    await area.set({ defaultMode: "diff" });

    area.deliver();
    await sync.settled();

    assert.deepStrictEqual(scripting.matches(), []);
  });

  it("applies the next change after one that failed", async function () {
    mock.method(console, "error", function () {});
    scripting.failing = true;
    await write("added");
    scripting.failing = false;

    await write("added");

    assert.deepStrictEqual(scripting.matches(), pages);
  });
});
