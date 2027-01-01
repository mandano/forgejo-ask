import assert from "node:assert";
import { describe, it } from "node:test";
import CommitLocationParser from "../../src/forgejo/CommitLocationParser";

describe("CommitLocationParser", function () {
  const parser = new CommitLocationParser();
  const sha = "23c072256a73d2843b3f915a9aa19aca3071a605";

  it("parses a commit page with a full sha", function () {
    assert.deepStrictEqual(parser.parse(`/spike/p11/commit/${sha}`), { owner: "spike", repo: "p11" });
  });

  it("parses a commit page with a short sha", function () {
    assert.deepStrictEqual(parser.parse("/spike/p11/commit/23c0722"), { owner: "spike", repo: "p11" });
  });

  it("parses a path with a trailing slash", function () {
    assert.deepStrictEqual(parser.parse("/spike/p11/commit/23c0722/"), { owner: "spike", repo: "p11" });
  });

  it("decodes encoded names", function () {
    assert.deepStrictEqual(parser.parse("/my%20org/p11/commit/23c0722"), { owner: "my org", repo: "p11" });
  });

  it("ignores a sha shorter than seven digits", function () {
    assert.strictEqual(parser.parse("/spike/p11/commit/23c072"), undefined);
  });

  it("ignores a branch name, which Forgejo answers with 404", function () {
    assert.strictEqual(parser.parse("/spike/p11/commit/main"), undefined);
  });

  it("ignores a path below the commit", function () {
    assert.strictEqual(parser.parse(`/spike/p11/commit/${sha}/load-branches-and-tags`), undefined);
  });

  it("ignores the diff download", function () {
    assert.strictEqual(parser.parse(`/spike/p11/commit/${sha}.diff`), undefined);
  });

  it("parses a commit opened in a PR", function () {
    assert.deepStrictEqual(parser.parse(`/spike/demo/pulls/1/commits/${sha}`), { owner: "spike", repo: "demo" });
  });

  it("ignores a PR's commit list", function () {
    assert.strictEqual(parser.parse("/spike/demo/pulls/1/commits"), undefined);
  });

  it("ignores the commit list", function () {
    assert.strictEqual(parser.parse("/spike/p11/commits/branch/main"), undefined);
  });
});
