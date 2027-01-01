import assert from "node:assert";
import { describe, it } from "node:test";
import RefNamePolicy from "../../src/http/RefNamePolicy";

describe("RefNamePolicy", function () {
  const policy = new RefNamePolicy();

  it("accepts a plain branch name", function () {
    assert.strictEqual(policy.isValid("main"), true);
  });

  it("accepts a name with slashes", function () {
    assert.strictEqual(policy.isValid("release/2.0"), true);
  });

  it("accepts a short sha, as a commit view shows it", function () {
    assert.strictEqual(policy.isValid("23c0722"), true);
  });

  it("rejects an empty name", function () {
    assert.strictEqual(policy.isValid(""), false);
  });

  it("rejects a lone @", function () {
    assert.strictEqual(policy.isValid("@"), false);
  });

  it("rejects a space", function () {
    assert.strictEqual(policy.isValid("feat x"), false);
  });

  it("rejects a control character", function () {
    assert.strictEqual(policy.isValid("feat\nx"), false);
  });

  it("rejects a colon", function () {
    assert.strictEqual(policy.isValid("a:b"), false);
  });

  it("rejects a tilde, caret, question mark, star, bracket or backslash", function () {
    const names = ["a~1", "a^1", "a?", "a*", "a[1]", "a\\b"];

    assert.deepStrictEqual(names.filter((name) => policy.isValid(name)), []);
  });

  it("rejects two dots", function () {
    assert.strictEqual(policy.isValid("a..b"), false);
  });

  it("rejects @{", function () {
    assert.strictEqual(policy.isValid("a@{1}"), false);
  });

  it("rejects a double slash", function () {
    assert.strictEqual(policy.isValid("a//b"), false);
  });

  it("rejects a leading slash", function () {
    assert.strictEqual(policy.isValid("/a"), false);
  });

  it("rejects a trailing slash", function () {
    assert.strictEqual(policy.isValid("a/"), false);
  });

  it("rejects a trailing dot", function () {
    assert.strictEqual(policy.isValid("a."), false);
  });

  it("rejects a component that starts with a dot", function () {
    assert.strictEqual(policy.isValid("a/.b"), false);
  });

  it("rejects a component that ends with .lock", function () {
    assert.strictEqual(policy.isValid("a.lock/b"), false);
  });

  it("rejects a name that looks like an option", function () {
    assert.strictEqual(policy.isValid("-x"), false);
  });

  it("rejects a name longer than the limit", function () {
    assert.strictEqual(policy.isValid("a".repeat(RefNamePolicy.MAX_LENGTH + 1)), false);
  });
});
