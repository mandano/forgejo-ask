import assert from "node:assert";
import { describe, it } from "node:test";
import ThreadPageUrl from "../../src/threads/ThreadPageUrl";

describe("ThreadPageUrl", function () {
  const urls = new ThreadPageUrl();

  it("links a PR thread to the PR's files page", function () {
    const url = urls.build({ kind: "pr", owner: "spike", repo: "demo", number: 12 }, "src/a.ts");

    assert.strictEqual(url, "/spike/demo/pulls/12/files");
  });

  it("links a commit thread to the commit", function () {
    const url = urls.build({ kind: "commit", owner: "spike", repo: "demo", sha: "1a2b3c" }, undefined);

    assert.strictEqual(url, "/spike/demo/commit/1a2b3c");
  });

  it("links a file view thread to its file on its ref", function () {
    const url = urls.build({ kind: "file", owner: "spike", repo: "demo", refKind: "branch", ref: "feat/x" }, "src/a.ts");

    assert.strictEqual(url, "/spike/demo/src/branch/feat/x/src/a.ts");
  });

  it("encodes each part of the ref and the path", function () {
    const url = urls.build({ kind: "file", owner: "spike", repo: "demo", refKind: "tag", ref: "v1 #2" }, "docs/a b?.md");

    assert.strictEqual(url, "/spike/demo/src/tag/v1%20%232/docs/a%20b%3F.md");
  });

  it("links a file view thread without a path to the ref", function () {
    const url = urls.build({ kind: "file", owner: "spike", repo: "demo", refKind: "branch", ref: "main" }, undefined);

    assert.strictEqual(url, "/spike/demo/src/branch/main");
  });
});
