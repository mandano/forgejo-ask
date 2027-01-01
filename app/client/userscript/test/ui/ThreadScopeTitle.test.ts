import assert from "node:assert";
import { describe, it } from "node:test";
import ThreadScopeTitle from "../../src/ui/ThreadScopeTitle";

describe("ThreadScopeTitle", function () {
  const titles = new ThreadScopeTitle();
  const sha = "1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b";

  it("names a PR", function () {
    assert.strictEqual(titles.format({ kind: "pr", owner: "spike", repo: "demo", number: 12 }), "spike/demo · PR #12");
  });

  it("names a commit by its short id", function () {
    assert.strictEqual(titles.format({ kind: "commit", owner: "spike", repo: "demo", sha }), "spike/demo · commit 1a2b3c4d5e");
  });

  it("names a file view's branch", function () {
    assert.strictEqual(titles.format({ kind: "file", owner: "spike", repo: "demo", refKind: "branch", ref: "feat/x" }), "spike/demo · branch feat/x");
  });

  it("names a file view's commit by its short id", function () {
    assert.strictEqual(titles.format({ kind: "file", owner: "spike", repo: "demo", refKind: "commit", ref: sha }), "spike/demo · commit 1a2b3c4d5e");
  });
});
