import assert from "node:assert";
import { describe, it } from "node:test";
import RequestGuard from "../../src/http/RequestGuard";

describe("RequestGuard", function () {
  const guard = new RequestGuard("0123456789abcdef", ["http://localhost:3000", "https://codeberg.org"]);

  it("accepts the right secret", function () {
    assert.strictEqual(guard.isSecretValid("0123456789abcdef"), true);
  });

  it("rejects a wrong secret", function () {
    assert.strictEqual(guard.isSecretValid("0123456789abcdeX"), false);
  });

  it("rejects a missing secret", function () {
    assert.strictEqual(guard.isSecretValid(undefined), false);
  });

  it("rejects a repeated secret header", function () {
    assert.strictEqual(guard.isSecretValid(["0123456789abcdef", "0123456789abcdef"]), false);
  });

  it("accepts the allowed origin", function () {
    assert.strictEqual(guard.isOriginAllowed("http://localhost:3000"), true);
  });

  it("accepts a missing origin", function () {
    assert.strictEqual(guard.isOriginAllowed(undefined), true);
  });

  it("accepts an extension origin", function () {
    assert.strictEqual(guard.isOriginAllowed("moz-extension://1234"), true);
  });

  it("rejects the literal null origin", function () {
    assert.strictEqual(guard.isOriginAllowed("null"), false);
  });

  it("rejects another origin", function () {
    assert.strictEqual(guard.isOriginAllowed("http://evil.example"), false);
  });

  it("accepts a second allowed origin", function () {
    assert.strictEqual(guard.isOriginAllowed("https://codeberg.org"), true);
  });
});
