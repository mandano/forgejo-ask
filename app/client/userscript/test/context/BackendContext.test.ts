import assert from "node:assert";
import { describe, it } from "node:test";
import BackendContext from "../../src/context/BackendContext";
import StorageContext from "../../src/context/StorageContext";
import CreateAppRuntime from "./CreateAppRuntime";

describe("BackendContext", function () {
  const runtime = new CreateAppRuntime().run();

  function create(): BackendContext {
    const storage = new StorageContext(runtime);
    return new BackendContext(runtime, storage);
  }

  it("shares one transport", function () {
    const context = create();

    assert.ok(context.transport === context.transport);
  });

  it("shares one ask client", function () {
    const context = create();

    assert.ok(context.askClient === context.askClient);
  });

  it("shares one capabilities client", function () {
    const context = create();

    assert.ok(context.capabilitiesClient === context.capabilitiesClient);
  });

  it("shares one repo cache client", function () {
    const context = create();

    assert.ok(context.repoCacheClient === context.repoCacheClient);
  });

  it("shares one resolve queue", function () {
    const context = create();

    assert.ok(context.resolves === context.resolves);
  });
});
