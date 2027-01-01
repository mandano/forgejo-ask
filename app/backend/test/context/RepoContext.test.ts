import assert from "node:assert";
import { describe, it } from "node:test";
import RepoContext from "../../src/context/RepoContext";
import SystemContext from "../../src/context/SystemContext";
import CreateBackendConfig from "../config/CreateBackendConfig";
import CreateAppRuntime from "./CreateAppRuntime";

describe("RepoContext", function () {
  const config = new CreateBackendConfig().run();
  const runtime = new CreateAppRuntime().run();
  const system = new SystemContext(config, runtime);

  it("builds the auth once", function () {
    const context = new RepoContext(config, runtime, system);

    assert.strictEqual(context.auth, context.auth);
  });

  it("shares one repo cache index", function () {
    const context = new RepoContext(config, runtime, system);

    assert.strictEqual(context.index, context.index);
  });

  it("shares one repo cache", function () {
    const context = new RepoContext(config, runtime, system);

    assert.strictEqual(context.repos, context.repos);
  });

  it("shares one worktree manager", function () {
    const context = new RepoContext(config, runtime, system);

    assert.strictEqual(context.worktrees, context.worktrees);
  });
});
