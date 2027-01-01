import assert from "node:assert";
import { describe, it } from "node:test";
import OutageLabels from "../../src/ui/OutageLabels";

describe("OutageLabels", function () {
  const labels = new OutageLabels();

  it("names a rejected secret", function () {
    assert.strictEqual(labels.reason("secret-rejected"), "secret rejected");
  });

  it("names a secret that isn't set", function () {
    assert.strictEqual(labels.reason("secret-missing"), "secret not set");
  });

  it("names a backend that wasn't reached", function () {
    assert.strictEqual(labels.reason("unreachable"), "backend not reached");
  });

  it("names a backend that answered with an error", function () {
    assert.strictEqual(labels.reason("error"), "backend error");
  });

  it("names a backend without a reply yet as not reached", function () {
    assert.strictEqual(labels.reason(undefined), "backend not reached");
  });

  it("starts a sentence about a rejected secret", function () {
    assert.strictEqual(labels.sentence("secret-rejected"), "The backend rejected the secret");
  });

  it("starts a sentence about a secret that isn't set", function () {
    assert.strictEqual(labels.sentence("secret-missing"), "The backend secret isn't set");
  });

  it("starts a sentence about a backend that wasn't reached", function () {
    assert.strictEqual(labels.sentence("unreachable"), "The backend can't be reached");
  });

  it("starts a sentence about a backend that answered with an error", function () {
    assert.strictEqual(labels.sentence("error"), "The backend answered with an error");
  });

  it("starts a sentence about a backend without a reply yet as not reached", function () {
    assert.strictEqual(labels.sentence(undefined), "The backend can't be reached");
  });
});
