import assert from "node:assert";
import { describe, it } from "node:test";
import LocalRepoIds from "../../src/local/LocalRepoIds";

describe("LocalRepoIds", function () {
  const ids = new LocalRepoIds("0123456789abcdef");

  it("gives the same id for the same path", function () {
    assert.strictEqual(ids.of("/home/me/demo"), new LocalRepoIds("0123456789abcdef").of("/home/me/demo"));
  });

  it("gives another id for another path", function () {
    assert.notStrictEqual(ids.of("/home/me/demo"), ids.of("/home/me/other"));
  });

  it("gives another id with another secret", function () {
    assert.notStrictEqual(ids.of("/home/me/demo"), new LocalRepoIds("fedcba9876543210").of("/home/me/demo"));
  });

  it("gives lower-case hex of the fixed length", function () {
    assert.match(ids.of("/home/me/demo"), /^[0-9a-f]{32}$/);
  });

  it("doesn't contain the path", function () {
    assert.doesNotMatch(ids.of("/home/me/demo"), /demo|home/);
  });
});
