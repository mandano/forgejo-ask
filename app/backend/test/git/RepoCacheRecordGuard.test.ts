import assert from "node:assert";
import { describe, it } from "node:test";
import RepoCacheRecordGuard from "../../src/git/RepoCacheRecordGuard";

describe("RepoCacheRecordGuard", function () {
  const guard = new RepoCacheRecordGuard();
  const record = { repo: "spike/demo", keep: true, lastUsedAt: "2026-12-20T10:00:00.000Z" };

  it("accepts a record", function () {
    assert.deepStrictEqual(guard.check(record), record);
  });

  it("drops unknown fields", function () {
    assert.deepStrictEqual(guard.check({ ...record, extra: 1 }), record);
  });

  it("rejects a record without keep", function () {
    assert.strictEqual(guard.check({ repo: "spike/demo", lastUsedAt: record.lastUsedAt }), undefined);
  });

  it("rejects a keep that isn't a boolean", function () {
    assert.strictEqual(guard.check({ ...record, keep: "yes" }), undefined);
  });

  it("rejects an empty repository", function () {
    assert.strictEqual(guard.check({ ...record, repo: "" }), undefined);
  });

  it("rejects a time that isn't a string", function () {
    assert.strictEqual(guard.check({ ...record, lastUsedAt: 5 }), undefined);
  });

  it("rejects null", function () {
    assert.strictEqual(guard.check(null), undefined);
  });
});
