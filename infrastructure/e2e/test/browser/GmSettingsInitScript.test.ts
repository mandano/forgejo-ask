import assert from "node:assert";
import { describe, it } from "node:test";
import GmSettingsInitScript from "../../src/browser/GmSettingsInitScript";
import RunInitScript from "./RunInitScript";

describe("GmSettingsInitScript", function () {
  const settingsScript = new GmSettingsInitScript();
  const runInitScript = new RunInitScript();
  const settings = { backendUrl: "http://127.0.0.1:8788", secret: "run-secret" };

  it("stores the settings as JSON under the shims' GM keys on the Forgejo origin", function () {
    const source = settingsScript.source("http://127.0.0.1:3100", settings);

    const result = runInitScript.run(source, "http://127.0.0.1:3100/e2e/demo/pulls/1/files");

    assert.deepStrictEqual(result.stored, { "__gm:backendUrl": "\"http://127.0.0.1:8788\"", "__gm:secret": "\"run-secret\"" });
  });

  it("leaves the optional buttons unset unless asked", function () {
    const source = settingsScript.source("http://127.0.0.1:3100", settings);

    const result = runInitScript.run(source, "http://127.0.0.1:3100/e2e/demo/pulls/1/files");

    assert.deepStrictEqual(Object.keys(result.stored), ["__gm:backendUrl", "__gm:secret"]);
  });

  it("ticks the optional buttons as the userscript stores them", function () {
    const source = settingsScript.source("http://127.0.0.1:3100", { ...settings, showPageButton: true, showFileButtons: true });

    const result = runInitScript.run(source, "http://127.0.0.1:3100/e2e/demo/pulls/1/files");

    assert.deepStrictEqual([result.stored["__gm:showPageButton"], result.stored["__gm:showFileButtons"]], ["\"true\"", "\"true\""]);
  });

  it("stores nothing on another origin", function () {
    const source = settingsScript.source("http://127.0.0.1:3100", settings);

    const result = runInitScript.run(source, "http://127.0.0.1:8788/v1/cache");

    assert.deepStrictEqual(result.stored, {});
  });
});
