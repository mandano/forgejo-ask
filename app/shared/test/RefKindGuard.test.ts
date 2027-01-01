import assert from "node:assert";
import { describe, it } from "node:test";
import RefKindGuard from "../src/RefKindGuard";

describe("RefKindGuard", function () {
  const guard = new RefKindGuard();

  it("accepts the branch kind", function () {
    assert.strictEqual(guard.check("branch"), "branch");
  });

  it("accepts the tag kind", function () {
    assert.strictEqual(guard.check("tag"), "tag");
  });

  it("accepts the commit kind", function () {
    assert.strictEqual(guard.check("commit"), "commit");
  });

  it("rejects an unknown kind", function () {
    assert.strictEqual(guard.check("tree"), undefined);
  });

  it("rejects a value that is not a string", function () {
    assert.strictEqual(guard.check(undefined), undefined);
  });
});
