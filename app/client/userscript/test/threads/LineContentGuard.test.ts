import assert from "node:assert";
import { describe, it } from "node:test";
import LineContentGuard from "../../src/threads/LineContentGuard";

describe("LineContentGuard", function () {
  const guard = new LineContentGuard();

  it("accepts text with context", function () {
    const content = { text: "a", before: ["b"], after: ["c"] };

    assert.deepStrictEqual(guard.check(content), content);
  });

  it("drops unknown fields", function () {
    const content = guard.check({ text: "a", before: [], after: [], extra: 1 });

    assert.deepStrictEqual(content, { text: "a", before: [], after: [] });
  });

  it("rejects text that is not a string", function () {
    assert.strictEqual(guard.check({ text: 1, before: [], after: [] }), undefined);
  });

  it("rejects missing context", function () {
    assert.strictEqual(guard.check({ text: "a", before: [] }), undefined);
  });

  it("rejects context that is not all strings", function () {
    assert.strictEqual(guard.check({ text: "a", before: ["b", 2], after: [] }), undefined);
  });

  it("rejects a non-object", function () {
    assert.strictEqual(guard.check("a"), undefined);
  });
});
