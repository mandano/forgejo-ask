import assert from "node:assert";
import { describe, it } from "node:test";
import BackendContext from "../../src/context/BackendContext";
import SettingsUiContext from "../../src/context/SettingsUiContext";
import StorageContext from "../../src/context/StorageContext";
import CreateAppRuntime from "./CreateAppRuntime";

describe("SettingsUiContext", function () {
  const runtime = new CreateAppRuntime().run();

  function create(): SettingsUiContext {
    const storage = new StorageContext(runtime);
    const backend = new BackendContext(runtime, storage);
    return new SettingsUiContext(runtime, storage, backend, undefined);
  }

  it("shares one model labels", function () {
    const context = create();

    assert.ok(context.modelLabels === context.modelLabels);
  });

  it("shares one settings popup", function () {
    const context = create();

    assert.ok(context.modal === context.modal);
  });

  it("shares one open threads popup", function () {
    const context = create();

    assert.ok(context.openThreads === context.openThreads);
  });
});
