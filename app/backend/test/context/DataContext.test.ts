import assert from "node:assert";
import { describe, it } from "node:test";
import DataContext from "../../src/context/DataContext";
import CreateBackendConfig from "../config/CreateBackendConfig";
import CreateAppRuntime from "./CreateAppRuntime";

describe("DataContext", function () {
  const config = new CreateBackendConfig().run();
  const runtime = new CreateAppRuntime().run();

  it("shares one system context", function () {
    const context = new DataContext(config, runtime);

    assert.strictEqual(context.system, context.system);
  });

  it("shares one repo context", function () {
    const context = new DataContext(config, runtime);

    assert.strictEqual(context.repo, context.repo);
  });

  it("shares one local repo context", function () {
    const context = new DataContext(config, runtime);

    assert.strictEqual(context.local, context.local);
  });

  it("shares one session context", function () {
    const context = new DataContext(config, runtime);

    assert.strictEqual(context.session, context.session);
  });
});
