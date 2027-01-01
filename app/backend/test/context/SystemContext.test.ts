import assert from "node:assert";
import { describe, it } from "node:test";
import SystemContext from "../../src/context/SystemContext";
import CreateBackendConfig from "../config/CreateBackendConfig";
import CreateAppRuntime from "./CreateAppRuntime";

describe("SystemContext", function () {
  const config = new CreateBackendConfig().run({ dataDir: "/data" });
  const runtime = new CreateAppRuntime().run();

  it("builds the file system once", function () {
    const context = new SystemContext(config, runtime);

    assert.strictEqual(context.files, context.files);
  });

  it("puts the paths below the configured data folder", function () {
    const context = new SystemContext(config, runtime);

    const sessions = context.paths.sessionsDir();

    assert.ok(sessions.startsWith("/data/"), sessions);
  });

  it("shares one lock", function () {
    const context = new SystemContext(config, runtime);

    assert.strictEqual(context.lock, context.lock);
  });

  it("builds git once", function () {
    const context = new SystemContext(config, runtime);

    assert.strictEqual(context.git, context.git);
  });
});
