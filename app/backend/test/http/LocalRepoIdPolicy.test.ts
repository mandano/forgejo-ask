import assert from "node:assert";
import { describe, it } from "node:test";
import LocalRepoIdPolicy from "../../src/http/LocalRepoIdPolicy";

describe("LocalRepoIdPolicy", function () {
  const policy = new LocalRepoIdPolicy();

  it("accepts 32 lower-case hex digits", function () {
    assert.strictEqual(policy.isValid("0123456789abcdef0123456789abcdef"), true);
  });

  it("rejects upper-case hex", function () {
    assert.strictEqual(policy.isValid("0123456789ABCDEF0123456789ABCDEF"), false);
  });

  it("rejects a shorter id", function () {
    assert.strictEqual(policy.isValid("0123456789abcdef"), false);
  });

  it("rejects a path", function () {
    assert.strictEqual(policy.isValid("/home/me/demo"), false);
  });
});
