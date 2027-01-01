import assert from "node:assert";
import { describe, it } from "node:test";
import CommitShaPolicy from "../../src/http/CommitShaPolicy";
import CommitTargetReader from "../../src/http/CommitTargetReader";
import JsonFields from "../../src/http/JsonFields";

describe("CommitTargetReader", function () {
  const reader = new CommitTargetReader(new JsonFields(), new CommitShaPolicy());
  const sha = "23c0722a1b2c3d4e5f60718293a4b5c6d7e8f901";

  it("reads the sha, title and message", function () {
    const target = reader.read({ kind: "commit", sha, title: "T", message: "M" });

    assert.deepStrictEqual(target, { kind: "commit", sha, title: "T", message: "M" });
  });

  it("accepts an empty message", function () {
    const target = reader.read({ kind: "commit", sha, title: "T", message: "" });

    assert.strictEqual(target.message, "");
  });

  it("rejects a short sha", function () {
    assert.throws(() => reader.read({ kind: "commit", sha: "23c0722", title: "T", message: "M" }), /target.sha must be a full commit sha/);
  });

  it("rejects a sha that isn't a string", function () {
    assert.throws(() => reader.read({ kind: "commit", sha: 1, title: "T", message: "M" }), /target.sha must be a string/);
  });

  it("rejects a missing title", function () {
    assert.throws(() => reader.read({ kind: "commit", sha, message: "M" }), /target.title must be a string/);
  });

  it("rejects a missing message", function () {
    assert.throws(() => reader.read({ kind: "commit", sha, title: "T" }), /target.message must be a string/);
  });
});
