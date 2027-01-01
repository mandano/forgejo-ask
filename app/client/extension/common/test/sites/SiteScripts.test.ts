import assert from "node:assert";
import { beforeEach, describe, it } from "node:test";
import SitePatterns from "../../src/sites/SitePatterns";
import SiteScripts from "../../src/sites/SiteScripts";
import Scripting from "../browser/Scripting";

describe("SiteScripts", function () {
  const patterns = new SitePatterns();
  let scripting: Scripting;
  let scripts: SiteScripts;

  beforeEach(function () {
    scripting = new Scripting();
    scripts = new SiteScripts(scripting, patterns);
  });

  it("registers the content script on the first site", async function () {
    await scripts.apply(["https://codeberg.org"]);

    assert.deepStrictEqual(scripting.scripts.get(SiteScripts.SCRIPT_ID), {
      id: "forgejo-ask",
      matches: patterns.pages("https://codeberg.org"),
      js: ["content.js"],
      runAt: "document_idle",
      persistAcrossSessions: true,
    });
  });

  it("replaces the sites of the registered script", async function () {
    await scripts.apply(["https://codeberg.org"]);

    await scripts.apply(["https://git.example.org"]);

    assert.deepStrictEqual(scripting.matches(), patterns.pages("https://git.example.org"));
  });

  it("unregisters the script when no site is left", async function () {
    await scripts.apply(["https://codeberg.org"]);

    await scripts.apply([]);

    assert.strictEqual(scripting.scripts.size, 0);
  });

  it("does nothing without a site and without a script", async function () {
    await scripts.apply([]);

    assert.strictEqual(scripting.scripts.size, 0);
  });

  it("lists the patterns of two ports of a host once", async function () {
    await scripts.apply(["http://localhost:3000", "http://localhost:3001"]);

    assert.deepStrictEqual(scripting.matches(), patterns.pages("http://localhost:3000"));
  });
});
