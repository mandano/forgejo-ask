import assert from "node:assert";
import { describe, it } from "node:test";
import ManifestBase from "@forgejo-ask/extension/build/ManifestBase";
import FirefoxManifest from "../src/FirefoxManifest";

describe("FirefoxManifest", function () {
  const manifest = new FirefoxManifest(new ManifestBase()).run({ version: "0.1.0.3", label: "0.1.0.3+dirty" });

  it("runs the background as a script", function () {
    assert.deepStrictEqual(manifest.background, { scripts: ["background.js"] });
  });

  it("has the add-on's id", function () {
    assert.strictEqual(manifest.browser_specific_settings.gecko.id, "forgejo-ask@forgejo-ask");
  });

  it("needs the first Firefox that shows what an add-on sends", function () {
    assert.strictEqual(manifest.browser_specific_settings.gecko.strict_min_version, "142.0");
  });

  it("declares that page content leaves the browser", function () {
    assert.deepStrictEqual(manifest.browser_specific_settings.gecko.data_collection_permissions, { required: ["websiteContent"] });
  });

  it("has no version name, which Firefox doesn't know", function () {
    assert.ok(!("version_name" in manifest));
  });
});
