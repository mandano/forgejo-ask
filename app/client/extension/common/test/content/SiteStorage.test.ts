import assert from "node:assert";
import { beforeEach, describe, it } from "node:test";
import WebStorage from "userscript/test/storage/WebStorage";
import SiteTrust from "userscript/trust/SiteTrust";
import SiteStorage from "../../src/content/SiteStorage";
import type SiteList from "../../src/sites/SiteList";
import CreateSiteList from "../sites/CreateSiteList";
import SiteStore from "../sites/SiteStore";

describe("SiteStorage", function () {
  const site = "https://codeberg.org";
  const threadKey = "forgejo-ask:spike/demo:1:src/a.ts:right3";
  let values: SiteStore;
  let sites: SiteList;
  let page: WebStorage;
  let storage: SiteStorage;

  beforeEach(function () {
    values = new SiteStore();
    sites = new CreateSiteList().run([site], values);
    page = new WebStorage();
    storage = new SiteStorage(page, sites, site);
  });

  it("stores a thread on an added site", function () {
    storage.setItem(threadKey, "{}");

    assert.strictEqual(page.getItem(threadKey), "{}");
  });

  it("stores no thread once the site is removed", function () {
    sites.remove(site);

    storage.setItem(threadKey, "{}");

    assert.strictEqual(page.length, 0);
  });

  it("stores no thread after the removed site was purged", function () {
    sites.remove(site);
    sites.forget(site);

    storage.setItem(threadKey, "{}");

    assert.strictEqual(page.length, 0);
  });

  it("stores no thread once the site's trust was removed on a page", function () {
    values.remove(SiteTrust.TRUSTED_KEY);

    storage.setItem(threadKey, "{}");

    assert.strictEqual(page.length, 0);
  });

  it("still queues a backend session for deletion on a removed site", function () {
    sites.remove(site);

    storage.setItem("forgejo-ask-resolve:s1", "1");

    assert.strictEqual(page.length, 1);
  });
});
