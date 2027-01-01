import assert from "node:assert";
import { beforeEach, describe, it } from "node:test";
import SiteTrust from "userscript/trust/SiteTrust";
import SiteList from "../../src/sites/SiteList";
import CreateSiteList from "./CreateSiteList";
import SiteStore from "./SiteStore";

describe("SiteList", function () {
  const site = "https://codeberg.org";
  const other = "https://git.example.org";
  const siteJson = JSON.stringify([site]);
  let values: SiteStore;
  let sites: SiteList;

  beforeEach(function () {
    values = new SiteStore();
    sites = new CreateSiteList().run([site], values);
  });

  it("lists an added site", function () {
    assert.deepStrictEqual(sites.added, [site]);
  });

  it("trusts an added site", function () {
    assert.strictEqual(sites.state(site), "trusted");
  });

  it("reports a site whose trust was removed on the page", function () {
    values.remove(SiteTrust.TRUSTED_KEY);

    assert.strictEqual(sites.state(site), "untrusted");
  });

  it("reports a site that was switched off on the page", function () {
    values.set(SiteTrust.OFF_KEY, siteJson);

    assert.strictEqual(sites.state(site), "off");
  });

  it("switches a site on again when it is added again", function () {
    values.set(SiteTrust.OFF_KEY, siteJson);

    sites.add(site);

    assert.strictEqual(sites.state(site), "trusted");
  });

  it("no longer lists a removed site", function () {
    sites.remove(site);

    assert.deepStrictEqual(sites.added, []);
  });

  it("no longer trusts a removed site", function () {
    sites.remove(site);

    assert.strictEqual(sites.state(site), "untrusted");
  });

  it("forgets a site whose threads are deleted", function () {
    sites.remove(site);

    sites.forget(site);

    assert.deepStrictEqual(sites.scriptOrigins, []);
  });

  it("keeps two removals written from separate copies", function () {
    const copy = new SiteStore();
    const elsewhere = new CreateSiteList().run([other], copy);
    elsewhere.remove(other);

    sites.remove(site);
    for (const [key, value] of copy.values) {
      if (key.startsWith(SiteList.NAMESPACE)) {
        values.values.set(key, value);
      }
    }

    assert.deepStrictEqual(sites.leaving, [site, other]);
  });

  it("ignores a stored key that names no site", function () {
    values.set("site:nonsense", "added");

    assert.deepStrictEqual(sites.added, [site]);
  });

  it("lists a removed site as leaving until its threads are deleted", function () {
    sites.remove(site);

    assert.deepStrictEqual(sites.leaving, [site]);
  });

  it("doesn't list a site as leaving that was added again before the visit", function () {
    sites.remove(site);

    sites.add(site);

    assert.deepStrictEqual(sites.leaving, []);
  });

  it("runs the script on added and leaving sites", function () {
    sites.add(other);

    sites.remove(site);

    assert.deepStrictEqual(sites.scriptOrigins, [other, site]);
  });
});
