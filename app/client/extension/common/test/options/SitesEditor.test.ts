import assert from "node:assert";
import { beforeEach, describe, it } from "node:test";
import SitesEditor from "../../src/options/SitesEditor";
import type SiteList from "../../src/sites/SiteList";
import SiteListFactory from "../../src/sites/SiteListFactory";
import ExtensionValueStore from "../../src/storage/ExtensionValueStore";
import Permissions from "../browser/Permissions";
import StorageArea from "../browser/StorageArea";
import CreateSitesEditor from "./CreateSitesEditor";

describe("SitesEditor", function () {
  let area: StorageArea;
  let permissions: Permissions;
  let sites: SiteList;
  let editor: SitesEditor;

  beforeEach(async function () {
    area = new StorageArea();
    permissions = new Permissions();
    const values = new ExtensionValueStore(area);
    await values.load();
    sites = new SiteListFactory().create(values);
    editor = new CreateSitesEditor().run(sites, permissions, values);
  });

  it("adds the site of the address", async function () {
    await editor.add("https://codeberg.org/forgejo/forgejo");

    assert.deepStrictEqual(sites.added, ["https://codeberg.org"]);
  });

  it("reports no error for an added site", async function () {
    assert.strictEqual(await editor.add("https://codeberg.org"), undefined);
  });

  it("asks the browser before anything is awaited", function () {
    void editor.add("https://codeberg.org");

    assert.strictEqual(permissions.requested.length, 1);
  });

  it("explains what an address looks like", async function () {
    assert.strictEqual(await editor.add("codeberg.org"), SitesEditor.NOT_AN_ADDRESS);
  });

  it("doesn't add a site the user refused", async function () {
    permissions.answer = false;

    await editor.add("https://codeberg.org");

    assert.deepStrictEqual(sites.added, []);
  });

  it("says that the user refused", async function () {
    permissions.answer = false;

    const error = await editor.add("https://codeberg.org");

    assert.strictEqual(error, "The browser didn't allow access to https://codeberg.org, so it wasn't added.");
  });

  it("reports a site that couldn't be saved", async function () {
    area.failing = true;

    assert.strictEqual(await editor.add("https://codeberg.org"), SitesEditor.NOT_SAVED);
  });

  it("removes a site", async function () {
    await editor.add("https://codeberg.org");

    await editor.remove("https://codeberg.org");

    assert.deepStrictEqual(sites.added, []);
  });

  it("reports a removal that couldn't be saved", async function () {
    await editor.add("https://codeberg.org");
    area.failing = true;

    assert.strictEqual(await editor.remove("https://codeberg.org"), SitesEditor.NOT_SAVED);
  });
});
