import assert from "node:assert";
import { describe, it } from "node:test";
import SessionTargets from "../../src/sessions/SessionTargets";
import CreateAskRequest from "../ask/CreateAskRequest";

describe("SessionTargets", function () {
  const targets = new SessionTargets();
  const createRequest = new CreateAskRequest();
  const sha = "a".repeat(40);

  it("keeps a PR target's number only", function () {
    assert.deepStrictEqual(targets.of(createRequest.prTarget(4)), { kind: "pr", pr: 4 });
  });

  it("keeps a commit target's sha only", function () {
    assert.deepStrictEqual(targets.of(createRequest.commitTarget(sha)), { kind: "commit", sha });
  });

  it("keeps a file target's ref, not its sha or text", function () {
    const target = { ...createRequest.fileTarget(sha, "tag", "v1.0"), text: { text: "a", firstLine: 1, trimmed: false } };

    assert.deepStrictEqual(targets.of(target), { kind: "file", refKind: "tag", ref: "v1.0" });
  });

  it("finds two PR targets with the same number the same", function () {
    assert.strictEqual(targets.same({ kind: "pr", pr: 1 }, { kind: "pr", pr: 1 }), true);
  });

  it("tells two PRs apart", function () {
    assert.strictEqual(targets.same({ kind: "pr", pr: 1 }, { kind: "pr", pr: 2 }), false);
  });

  it("tells two commits apart", function () {
    assert.strictEqual(targets.same({ kind: "commit", sha }, { kind: "commit", sha: "b".repeat(40) }), false);
  });

  it("finds a file view of the same branch the same", function () {
    assert.strictEqual(targets.same({ kind: "file", refKind: "branch", ref: "main" }, { kind: "file", refKind: "branch", ref: "main" }), true);
  });

  it("tells a branch from a tag of the same name", function () {
    assert.strictEqual(targets.same({ kind: "file", refKind: "branch", ref: "v1" }, { kind: "file", refKind: "tag", ref: "v1" }), false);
  });

  it("tells a commit page from a commit view of the same sha", function () {
    assert.strictEqual(targets.same({ kind: "commit", sha }, { kind: "file", refKind: "commit", ref: sha }), false);
  });
});
