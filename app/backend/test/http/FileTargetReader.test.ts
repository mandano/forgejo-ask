import assert from "node:assert";
import { describe, it } from "node:test";
import RefKindGuard from "@forgejo-ask/shared/RefKindGuard";
import CommitShaPolicy from "../../src/http/CommitShaPolicy";
import FileTargetReader from "../../src/http/FileTargetReader";
import JsonFields from "../../src/http/JsonFields";
import RefNamePolicy from "../../src/http/RefNamePolicy";

describe("FileTargetReader", function () {
  const reader = new FileTargetReader(new JsonFields(), new CommitShaPolicy(), new RefNamePolicy(), new RefKindGuard());
  const sha = "c22a0cc1b2c3d4e5f60718293a4b5c6d7e8f9012";
  const text = { text: "a\n", firstLine: 1, trimmed: false };

  it("reads the ref kind, ref, sha and text", function () {
    const target = reader.read({ kind: "file", refKind: "branch", ref: "feat/x", sha, text });

    assert.deepStrictEqual(target, { kind: "file", refKind: "branch", ref: "feat/x", sha, text });
  });

  it("reads a target without text", function () {
    const target = reader.read({ kind: "file", refKind: "tag", ref: "release/2.0", sha });

    assert.strictEqual("text" in target, false);
  });

  it("reads null text as none", function () {
    const target = reader.read({ kind: "file", refKind: "tag", ref: "v1.0", sha, text: null });

    assert.strictEqual("text" in target, false);
  });

  it("rejects an unknown ref kind", function () {
    assert.throws(() => reader.read({ kind: "file", refKind: "tree", ref: "main", sha }), /target.refKind must be one of branch, tag, commit/);
  });

  it("rejects an invalid ref name", function () {
    assert.throws(() => reader.read({ kind: "file", refKind: "branch", ref: "a..b", sha }), /target.ref must be a valid branch or tag name/);
  });

  it("rejects a short sha", function () {
    assert.throws(() => reader.read({ kind: "file", refKind: "commit", ref: "c22a0cc", sha: "c22a0cc" }), /target.sha must be a full commit sha/);
  });

  it("rejects text that isn't an object", function () {
    assert.throws(() => reader.read({ kind: "file", refKind: "branch", ref: "main", sha, text: "a" }), /target.text must be an object/);
  });

  it("rejects a first line of zero", function () {
    assert.throws(() => reader.read({ kind: "file", refKind: "branch", ref: "main", sha, text: { ...text, firstLine: 0 } }), /target.text.firstLine must be a positive integer/);
  });

  it("rejects text without trimmed", function () {
    assert.throws(() => reader.read({ kind: "file", refKind: "branch", ref: "main", sha, text: { text: "a", firstLine: 1 } }), /target.text.trimmed must be a boolean/);
  });
});
