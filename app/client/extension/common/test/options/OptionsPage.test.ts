import assert from "node:assert";
import { beforeEach, describe, it } from "node:test";
import { parseHTML } from "linkedom";
import SiteTrust from "userscript/trust/SiteTrust";
import OptionsPage from "../../src/options/OptionsPage";
import SitesEditor from "../../src/options/SitesEditor";
import type SiteList from "../../src/sites/SiteList";
import Permissions from "../browser/Permissions";
import CreateSiteList from "../sites/CreateSiteList";
import CreateSitesEditor from "./CreateSitesEditor";
import SiteStore from "../sites/SiteStore";

describe("OptionsPage", function () {
  const site = "https://codeberg.org";
  let window: Window & typeof globalThis;
  let document: Document;
  let values: SiteStore;
  let sites: SiteList;

  beforeEach(function () {
    ({ window, document } = parseHTML("<!DOCTYPE html><html><head></head><body></body></html>"));
    values = new SiteStore();
    sites = new CreateSiteList().run([], values);
  });

  function show(): void {
    const settled = { settled: () => Promise.resolve() };
    const editor = new CreateSitesEditor().run(sites, new Permissions(), settled);
    new OptionsPage(document, sites, editor).show();
  }

  function texts(selector: string): (string | null)[] {
    return [...document.querySelectorAll(selector)].map((element) => element.textContent);
  }

  async function submit(address: string): Promise<void> {
    const input = document.querySelector("input");
    const form = document.querySelector("form");
    if (input === null || form === null) {
      assert.fail("the page should have a form");
    }

    input.value = address;
    form.dispatchEvent(new window.Event("submit", { cancelable: true }));
    await new Promise((resolve) => setImmediate(resolve));
  }

  it("lists the added sites", function () {
    sites.add(site);

    show();

    assert.deepStrictEqual(texts("li span"), [site]);
  });

  it("says so when there are none", function () {
    show();

    assert.ok(texts("section p").includes("No sites yet."));
  });

  it("lists a site added in the form", async function () {
    show();

    await submit(site);

    assert.deepStrictEqual(texts("li span"), [site]);
  });

  it("shows why an address wasn't added", async function () {
    show();

    await submit("codeberg.org");

    assert.deepStrictEqual(texts("[role=status]"), [SitesEditor.NOT_AN_ADDRESS]);
  });

  it("marks a site that is switched off", function () {
    sites.add(site);
    values.set(SiteTrust.OFF_KEY, JSON.stringify([site]));

    show();

    assert.deepStrictEqual(texts("li small"), ["switched off there"]);
  });

  it("shows a removed site as being removed", async function () {
    sites.add(site);
    show();

    document.querySelector("li button")?.dispatchEvent(new window.Event("click"));
    await new Promise((resolve) => setImmediate(resolve));

    assert.deepStrictEqual(texts("h2"), ["Being removed"]);
  });

  it("drops a removed site when the user comes back from its page", function () {
    sites.add(site);
    sites.remove(site);
    show();
    sites.forget(site);

    document.dispatchEvent(new window.Event("visibilitychange"));

    assert.deepStrictEqual(texts("h2"), []);
  });
});
