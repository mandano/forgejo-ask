import assert from "node:assert";
import { afterEach, describe, it } from "node:test";
import RepoContext from "../../src/context/RepoContext";
import SessionContext from "../../src/context/SessionContext";
import SystemContext from "../../src/context/SystemContext";
import CreateBackendConfig from "../config/CreateBackendConfig";
import CreateTempDir from "../files/CreateTempDir";
import CreateAppRuntime from "./CreateAppRuntime";

describe("SessionContext", function () {
  const temp = new CreateTempDir();
  const config = new CreateBackendConfig().run();
  const runtime = new CreateAppRuntime().run();
  const system = new SystemContext(config, runtime);
  const repo = new RepoContext(config, runtime, system);

  afterEach(async function () {
    await temp.remove();
  });

  it("shares one session registry", function () {
    const context = new SessionContext(config, runtime, system, repo);

    assert.strictEqual(context.registry, context.registry);
  });

  it("shares one transcript store", function () {
    const context = new SessionContext(config, runtime, system, repo);

    assert.strictEqual(context.transcripts, context.transcripts);
  });

  it("shares one map of session targets", function () {
    const context = new SessionContext(config, runtime, system, repo);

    assert.strictEqual(context.targets, context.targets);
  });

  it("shares one cleaner", function () {
    const context = new SessionContext(config, runtime, system, repo);

    assert.strictEqual(context.cleaner, context.cleaner);
  });

  it("shares one session expiry job", function () {
    const context = new SessionContext(config, runtime, system, repo);

    assert.strictEqual(context.expiryJob, context.expiryJob);
  });

  it("finds no session in an empty data folder", async function () {
    const dataDir = await temp.run();
    const emptyConfig = new CreateBackendConfig().run({ dataDir });
    const emptySystem = new SystemContext(emptyConfig, runtime);
    const emptyRepo = new RepoContext(emptyConfig, runtime, emptySystem);
    const context = new SessionContext(emptyConfig, runtime, emptySystem, emptyRepo);

    const record = await context.registry.find("6f1c2b8e-4d3a-4f5e-9a7b-1c2d3e4f5a6b");

    assert.strictEqual(record, undefined);
  });
});
