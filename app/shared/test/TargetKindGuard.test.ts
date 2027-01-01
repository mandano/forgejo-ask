import assert from "node:assert";
import { describe, it } from "node:test";
import TargetKindGuard from "../src/TargetKindGuard";

describe("TargetKindGuard", function () {
  const guard = new TargetKindGuard();

  it("accepts the pr kind", function () {
    assert.strictEqual(guard.check("pr"), "pr");
  });

  it("accepts the commit kind", function () {
    assert.strictEqual(guard.check("commit"), "commit");
  });

  it("accepts the file kind", function () {
    assert.strictEqual(guard.check("file"), "file");
  });

  it("rejects an unknown kind", function () {
    assert.strictEqual(guard.check("folder"), undefined);
  });

  it("rejects a value that is not a string", function () {
    assert.strictEqual(guard.check(1), undefined);
  });
});
