import assert from "node:assert";
import { describe, it } from "node:test";
import AskModeGuard from "@forgejo-ask/shared/AskModeGuard";
import RepoSettingsGuard from "../../src/settings/RepoSettingsGuard";

describe("RepoSettingsGuard", function () {
  const guard = new RepoSettingsGuard(new AskModeGuard());

  it("accepts mode and local clone", function () {
    const settings = { mode: "checkout", localRepoId: "a".repeat(32) };

    assert.deepStrictEqual(guard.check(settings), settings);
  });

  it("accepts the choice to keep the clone", function () {
    assert.deepStrictEqual(guard.check({ keepRepoCache: true }), { keepRepoCache: true });
  });

  it("drops a keep choice that isn't true", function () {
    assert.deepStrictEqual(guard.check({ keepRepoCache: "yes" }), {});
  });

  it("drops an unknown mode", function () {
    assert.deepStrictEqual(guard.check({ mode: "everything" }), {});
  });

  it("drops a local clone that isn't a string", function () {
    assert.deepStrictEqual(guard.check({ localRepoId: 7 }), {});
  });

  it("accepts a model", function () {
    assert.deepStrictEqual(guard.check({ model: "local" }), { model: "local" });
  });

  it("drops a model that isn't a string", function () {
    assert.deepStrictEqual(guard.check({ model: 7 }), {});
  });

  it("drops an empty model", function () {
    assert.deepStrictEqual(guard.check({ model: "" }), {});
  });

  it("drops an empty local clone", function () {
    assert.deepStrictEqual(guard.check({ localRepoId: "" }), {});
  });

  it("drops other fields", function () {
    assert.deepStrictEqual(guard.check({ mode: "diff", path: "/home/someone/demo" }), { mode: "diff" });
  });

  it("reads a non-object as empty", function () {
    assert.deepStrictEqual(guard.check("diff"), {});
  });
});
