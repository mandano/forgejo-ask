import assert from "node:assert";
import { describe, it } from "node:test";
import ManifestBase from "@forgejo-ask/extension/build/ManifestBase";
import ChromeManifest from "../src/ChromeManifest";

describe("ChromeManifest", function () {
  const manifest = new ChromeManifest(new ManifestBase()).run({ version: "0.1.0.3", label: "0.1.0.3+dirty" });

  it("runs the background as a service worker", function () {
    assert.deepStrictEqual(manifest.background, { service_worker: "background.js" });
  });

  it("shows the label as the version's name", function () {
    assert.deepStrictEqual([manifest.version, manifest.version_name], ["0.1.0.3", "0.1.0.3+dirty"]);
  });

  it("has no settings for Firefox", function () {
    assert.ok(!("browser_specific_settings" in manifest));
  });
});
