import assert from "node:assert";
import { describe, it } from "node:test";
import StorageContext from "../../src/context/StorageContext";
import CreateAppRuntime from "./CreateAppRuntime";

describe("StorageContext", function () {
  const runtime = new CreateAppRuntime().run();

  it("shares one mode guard", function () {
    const context = new StorageContext(runtime);

    assert.ok(context.modeGuard === context.modeGuard);
  });

  it("shares one value store", function () {
    const context = new StorageContext(runtime);

    assert.ok(context.values === context.values);
  });

  it("shares one settings store", function () {
    const context = new StorageContext(runtime);

    assert.ok(context.settings === context.settings);
  });

  it("shares one site trust", function () {
    const context = new StorageContext(runtime);

    assert.ok(context.siteTrust === context.siteTrust);
  });

  it("shares one browser storage", function () {
    const context = new StorageContext(runtime);

    assert.ok(context.browser === context.browser);
  });

  it("shares one thread store", function () {
    const context = new StorageContext(runtime);

    assert.ok(context.threads === context.threads);
  });
});
