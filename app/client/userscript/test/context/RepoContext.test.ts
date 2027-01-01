import assert from "node:assert";
import { describe, it } from "node:test";
import BackendContext from "../../src/context/BackendContext";
import RepoContext from "../../src/context/RepoContext";
import StorageContext from "../../src/context/StorageContext";
import type PrLocationDto from "../../src/forgejo/PrLocationDto";
import CreateAppRuntime from "./CreateAppRuntime";

describe("RepoContext", function () {
  const runtime = new CreateAppRuntime().run();
  const location: PrLocationDto = { kind: "pr", owner: "spike", repo: "demo", number: 1 };

  function create(): RepoContext {
    const storage = new StorageContext(runtime);
    const backend = new BackendContext(runtime, storage);
    return new RepoContext(location, storage, backend);
  }

  it("asks the backend about the location's repository", function () {
    const context = create();

    assert.strictEqual(context.capabilities.repo, "spike/demo");
  });

  it("shares one capabilities", function () {
    const context = create();

    assert.ok(context.capabilities === context.capabilities);
  });

  it("shares one repo settings store", function () {
    const context = create();

    assert.ok(context.settings === context.settings);
  });

  it("shares one local repo chooser", function () {
    const context = create();

    assert.ok(context.localRepos === context.localRepos);
  });

  it("shares one mode resolver", function () {
    const context = create();

    assert.ok(context.modeResolver === context.modeResolver);
  });
});
