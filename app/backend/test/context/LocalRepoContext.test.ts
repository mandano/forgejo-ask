import assert from "node:assert";
import { describe, it } from "node:test";
import LocalRepoContext from "../../src/context/LocalRepoContext";
import SystemContext from "../../src/context/SystemContext";
import CreateBackendConfig from "../config/CreateBackendConfig";
import CreateAppRuntime from "./CreateAppRuntime";

describe("LocalRepoContext", function () {
  const config = new CreateBackendConfig().run();
  const runtime = new CreateAppRuntime().run();
  const system = new SystemContext(config, runtime);

  it("shares one finder, so its catalog of clones is kept in one place", function () {
    const context = new LocalRepoContext(config, runtime, system);

    assert.strictEqual(context.finder, context.finder);
  });

  it("finds no clone without local roots", async function () {
    const context = new LocalRepoContext(config, runtime, system);

    const clones = await context.finder.find("o/r");

    assert.deepStrictEqual(clones, []);
  });
});
