import assert from "node:assert";
import { describe, it } from "node:test";
import ManifestBase from "../../src/build/ManifestBase";

describe("ManifestBase", function () {
  const manifest = new ManifestBase().run("1.2.3.4");

  it("has the given version", function () {
    assert.strictEqual(manifest.version, "1.2.3.4");
  });

  it("says in its description that it needs the backend", function () {
    assert.match(manifest.description, /Needs the self-hosted Forgejo Ask backend/);
  });

  it("has a description within Chrome's limit of 132 characters", function () {
    assert.ok(manifest.description.length <= 132);
  });

  it("asks for no permission beyond storage and scripting", function () {
    assert.deepStrictEqual(manifest.permissions, ["storage", "scripting"]);
  });

  it("reaches only the local backend by default", function () {
    assert.deepStrictEqual(manifest.host_permissions, ["http://127.0.0.1/*", "http://localhost/*"]);
  });

  it("runs on no site by default", function () {
    assert.ok(!("content_scripts" in manifest));
  });

  it("can't be messaged by web pages", function () {
    assert.ok(!("externally_connectable" in manifest));
  });

  it("doesn't upgrade requests to the http backend, as Firefox's default policy does", function () {
    assert.ok(!manifest.content_security_policy.extension_pages.includes("upgrade-insecure-requests"));
  });
});
