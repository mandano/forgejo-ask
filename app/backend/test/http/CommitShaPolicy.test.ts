import assert from "node:assert";
import { describe, it } from "node:test";
import CommitShaPolicy from "../../src/http/CommitShaPolicy";

describe("CommitShaPolicy", function () {
  const policy = new CommitShaPolicy();

  it("accepts a SHA-1 sha", function () {
    assert.strictEqual(policy.isValid("23c0722a1b2c3d4e5f60718293a4b5c6d7e8f901"), true);
  });

  it("accepts a SHA-256 sha", function () {
    assert.strictEqual(policy.isValid("a".repeat(64)), true);
  });

  it("rejects a short sha", function () {
    assert.strictEqual(policy.isValid("23c0722"), false);
  });

  it("rejects a length between the two", function () {
    assert.strictEqual(policy.isValid("a".repeat(50)), false);
  });

  it("rejects upper-case hex", function () {
    assert.strictEqual(policy.isValid("A".repeat(40)), false);
  });

  it("rejects a branch name", function () {
    assert.strictEqual(policy.isValid("main"), false);
  });

  it("rejects an option", function () {
    assert.strictEqual(policy.isValid(`--upload-pack=${"a".repeat(30)}`), false);
  });
});
