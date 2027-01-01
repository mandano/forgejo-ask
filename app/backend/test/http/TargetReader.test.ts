import assert from "node:assert";
import { describe, it } from "node:test";
import CreateAskRequestValidator from "./CreateAskRequestValidator";

describe("TargetReader", function () {
  const reader = new CreateAskRequestValidator().targetReader();
  const sha = "23c0722a1b2c3d4e5f60718293a4b5c6d7e8f901";

  it("reads a body without target as a PR question", function () {
    const target = reader.read({ pr: 2, prTitle: "T", prDescription: "D" });

    assert.deepStrictEqual(target, { kind: "pr", pr: 2, title: "T", description: "D" });
  });

  it("reads a null target as a PR question", function () {
    const target = reader.read({ target: null, pr: 2, prTitle: "T", prDescription: "D" });

    assert.strictEqual(target.kind, "pr");
  });

  it("prefers the target to the PR fields of older clients", function () {
    const target = reader.read({ target: { kind: "pr", pr: 3, title: "New", description: "" }, pr: 2, prTitle: "Old", prDescription: "" });

    assert.deepStrictEqual(target, { kind: "pr", pr: 3, title: "New", description: "" });
  });

  it("reads a commit target", function () {
    const target = reader.read({ target: { kind: "commit", sha, title: "T", message: "" } });

    assert.strictEqual(target.kind, "commit");
  });

  it("reads a file target", function () {
    const target = reader.read({ target: { kind: "file", refKind: "branch", ref: "main", sha } });

    assert.strictEqual(target.kind, "file");
  });

  it("rejects a target that isn't an object", function () {
    assert.throws(() => reader.read({ target: "pr" }), /target must be an object with a kind/);
  });

  it("rejects a target without a kind", function () {
    assert.throws(() => reader.read({ target: { pr: 1 } }), /target.kind must be one of pr, commit, file/);
  });

  it("rejects an unknown kind", function () {
    assert.throws(() => reader.read({ target: { kind: "folder" } }), /target.kind must be one of pr, commit, file/);
  });
});
