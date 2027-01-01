import assert from "node:assert";
import { describe, it } from "node:test";
import RepoNamePolicy from "../../src/http/RepoNamePolicy";

describe("RepoNamePolicy", function () {
  const policy = new RepoNamePolicy();

  it("accepts owner/name", function () {
    assert.strictEqual(policy.isValid("spike/demo-repo.js"), true);
  });

  it("rejects a name without owner", function () {
    assert.strictEqual(policy.isValid("demo"), false);
  });

  it("rejects a parent segment", function () {
    assert.strictEqual(policy.isValid("../demo"), false);
  });

  it("rejects a current-directory segment", function () {
    assert.strictEqual(policy.isValid("spike/."), false);
  });

  it("rejects a segment that looks like an option", function () {
    assert.strictEqual(policy.isValid("spike/-demo"), false);
  });

  it("rejects extra path segments", function () {
    assert.strictEqual(policy.isValid("spike/demo/x"), false);
  });

  it("rejects URL characters", function () {
    assert.strictEqual(policy.isValid("spike/demo?x=1"), false);
  });
});
