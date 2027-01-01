import assert from "node:assert";
import { describe, it } from "node:test";
import CacheClearResultGuard from "../../src/backend/CacheClearResultGuard";

describe("CacheClearResultGuard", function () {
  const guard = new CacheClearResultGuard();

  it("accepts two counts", function () {
    assert.deepStrictEqual(guard.check({ deleted: 2, inUse: 0 }), { deleted: 2, inUse: 0 });
  });

  it("drops unknown fields", function () {
    assert.deepStrictEqual(guard.check({ deleted: 1, inUse: 1, extra: true }), { deleted: 1, inUse: 1 });
  });

  it("rejects a missing count", function () {
    assert.strictEqual(guard.check({ deleted: 1 }), undefined);
  });

  it("rejects a negative count", function () {
    assert.strictEqual(guard.check({ deleted: -1, inUse: 0 }), undefined);
  });

  it("rejects a count that isn't a whole number", function () {
    assert.strictEqual(guard.check({ deleted: 0.5, inUse: 0 }), undefined);
  });

  it("rejects null", function () {
    assert.strictEqual(guard.check(null), undefined);
  });
});
