import assert from "node:assert";
import { describe, it } from "node:test";
import SessionIdPolicy from "../../src/http/SessionIdPolicy";

describe("SessionIdPolicy", function () {
  const policy = new SessionIdPolicy();

  it("accepts a lowercase UUID", function () {
    assert.strictEqual(policy.isValid("0f8fad5b-d9cb-469f-a165-70867728950e"), true);
  });

  it("rejects a path", function () {
    assert.strictEqual(policy.isValid("../0f8fad5b-d9cb-469f-a165-70867728950e"), false);
  });

  it("rejects an empty id", function () {
    assert.strictEqual(policy.isValid(""), false);
  });
});
