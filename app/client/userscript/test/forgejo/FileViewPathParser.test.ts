import assert from "node:assert";
import { describe, it } from "node:test";
import RefKindGuard from "@forgejo-ask/shared/RefKindGuard";
import FileViewPathParser from "../../src/forgejo/FileViewPathParser";

describe("FileViewPathParser", function () {
  const parser = new FileViewPathParser(new RefKindGuard());

  it("reads a branch view, keeping ref and path together", function () {
    const view = parser.parse("/spike/p11/src/branch/feat/x/src/lib/math.ts");

    assert.deepStrictEqual(view, { owner: "spike", repo: "p11", refKind: "branch", refAndPath: "feat/x/src/lib/math.ts" });
  });

  it("reads a tag view", function () {
    const view = parser.parse("/spike/p11/src/tag/release/2.0/README.md");

    assert.deepStrictEqual(view, { owner: "spike", repo: "p11", refKind: "tag", refAndPath: "release/2.0/README.md" });
  });

  it("reads a commit view", function () {
    const view = parser.parse("/spike/p11/src/commit/c22a0cc/src/lib/math.ts");

    assert.deepStrictEqual(view, { owner: "spike", repo: "p11", refKind: "commit", refAndPath: "c22a0cc/src/lib/math.ts" });
  });

  it("decodes the path", function () {
    const view = parser.parse("/spike/p11/src/branch/main/docs/my%20notes.txt");

    assert.deepStrictEqual(view, { owner: "spike", repo: "p11", refKind: "branch", refAndPath: "main/docs/my notes.txt" });
  });

  it("reads nothing from an unknown ref kind", function () {
    assert.strictEqual(parser.parse("/spike/p11/src/main/README.md"), undefined);
  });

  it("reads nothing from another page", function () {
    assert.strictEqual(parser.parse("/spike/p11/commit/c22a0cc"), undefined);
  });

  it("reads nothing from a path that can't be decoded", function () {
    assert.strictEqual(parser.parse("/spike/p11/src/branch/main/%E0%A4%A"), undefined);
  });
});
