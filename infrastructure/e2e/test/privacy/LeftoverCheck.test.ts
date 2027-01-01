import assert from "node:assert";
import { describe, it } from "node:test";
import LeftoverCheck from "../../src/privacy/LeftoverCheck";

describe("LeftoverCheck", function () {
  const check = new LeftoverCheck();

  it("finds the userscript's keys", function () {
    const leftovers = check.leftovers(["forgejo-ask:e2e/demo:1:pr", "forgejo-ask-resolve-queue"]);

    assert.deepStrictEqual(leftovers, ["forgejo-ask:e2e/demo:1:pr", "forgejo-ask-resolve-queue"]);
  });

  it("ignores Forgejo's own keys", function () {
    const leftovers = check.leftovers(["diff-file-tree", "__gm:secret"]);

    assert.deepStrictEqual(leftovers, []);
  });
});
