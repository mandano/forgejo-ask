import assert from "node:assert";
import { describe, it } from "node:test";
import RefKindGuard from "@forgejo-ask/shared/RefKindGuard";
import SessionTargetGuard from "../../src/sessions/SessionTargetGuard";

describe("SessionTargetGuard", function () {
  const guard = new SessionTargetGuard(new RefKindGuard());
  const sha = "a".repeat(40);

  it("reads a PR target", function () {
    assert.deepStrictEqual(guard.check({ target: { kind: "pr", pr: 2 } }), { kind: "pr", pr: 2 });
  });

  it("reads a commit target", function () {
    assert.deepStrictEqual(guard.check({ target: { kind: "commit", sha } }), { kind: "commit", sha });
  });

  it("reads a file target", function () {
    assert.deepStrictEqual(guard.check({ target: { kind: "file", refKind: "branch", ref: "feat/x" } }), { kind: "file", refKind: "branch", ref: "feat/x" });
  });

  it("reads an old record by its PR number", function () {
    assert.deepStrictEqual(guard.check({ pr: 5 }), { kind: "pr", pr: 5 });
  });

  it("prefers the target to a PR number", function () {
    assert.deepStrictEqual(guard.check({ pr: 5, target: { kind: "commit", sha } }), { kind: "commit", sha });
  });

  it("rejects a record with neither", function () {
    assert.strictEqual(guard.check({}), undefined);
  });

  it("rejects a target without a kind", function () {
    assert.strictEqual(guard.check({ target: { pr: 2 } }), undefined);
  });

  it("rejects an unknown kind", function () {
    assert.strictEqual(guard.check({ target: { kind: "folder" } }), undefined);
  });

  it("rejects a commit target without a sha", function () {
    assert.strictEqual(guard.check({ target: { kind: "commit", sha: "" } }), undefined);
  });

  it("rejects a file target with an unknown ref kind", function () {
    assert.strictEqual(guard.check({ target: { kind: "file", refKind: "tree", ref: "main" } }), undefined);
  });

  it("rejects a file target without a ref", function () {
    assert.strictEqual(guard.check({ target: { kind: "file", refKind: "tag" } }), undefined);
  });
});
