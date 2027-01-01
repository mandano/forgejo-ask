import assert from "node:assert";
import { beforeEach, describe, it } from "node:test";
import SitePatterns from "../../src/sites/SitePatterns";
import SitePermissions from "../../src/sites/SitePermissions";
import Permissions from "../browser/Permissions";

describe("SitePermissions", function () {
  const backend = ["http://127.0.0.1/*", "http://localhost/*"];
  let browser: Permissions;
  let permissions: SitePermissions;

  beforeEach(function () {
    browser = new Permissions();
    permissions = new SitePermissions(browser, new SitePatterns());
  });

  it("asks for the site and the backend's hosts", async function () {
    await permissions.request("https://codeberg.org");

    assert.deepStrictEqual(browser.requested, [["https://codeberg.org/*", ...backend]]);
  });

  it("asks before anything is awaited, while the click still counts", function () {
    void permissions.request("https://codeberg.org");

    assert.strictEqual(browser.requested.length, 1);
  });

  it("reports the user's no", async function () {
    browser.answer = false;

    assert.strictEqual(await permissions.request("https://codeberg.org"), false);
  });

  it("reports a request the browser refuses as not granted", async function () {
    browser.refusing = true;

    assert.strictEqual(await permissions.request("https://codeberg.org"), false);
  });

  it("gives back the permission of a site that is gone", async function () {
    browser.granted.add("https://codeberg.org/*");

    await permissions.release(["https://codeberg.org"], []);

    assert.deepStrictEqual([...browser.granted], backend);
  });

  it("keeps a permission another port of the host needs", async function () {
    browser.granted.add("https://git.example.org/*");

    await permissions.release(["https://git.example.org:8443"], ["https://git.example.org"]);

    assert.ok(browser.granted.has("https://git.example.org/*"));
  });

  it("keeps the backend's hosts when a site there is gone", async function () {
    await permissions.release(["http://localhost:3000"], []);

    assert.deepStrictEqual([...browser.granted], backend);
  });

  it("keeps the permission of a site that is being added", async function () {
    browser.granted.add("https://git.example.org/*");

    await permissions.release(["https://codeberg.org"], []);

    assert.ok(browser.granted.has("https://git.example.org/*"));
  });
});
