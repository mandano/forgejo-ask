import assert from "node:assert";
import { describe, it } from "node:test";
import ReadManifestString from "./ReadManifestString";

describe("ReadManifestString", function () {
  const read = new ReadManifestString();

  it("reads a nested string", function () {
    const value = read.run({ engines: { node: ">=26" } }, ["engines", "node"]);

    assert.strictEqual(value, ">=26");
  });

  it("returns undefined for a missing key", function () {
    const value = read.run({ engines: {} }, ["engines", "node"]);

    assert.strictEqual(value, undefined);
  });

  it("returns undefined for a value that is not a string", function () {
    const value = read.run({ engines: { node: 26 } }, ["engines", "node"]);

    assert.strictEqual(value, undefined);
  });

  it("returns undefined when a parent is null", function () {
    const value = read.run({ engines: null }, ["engines", "node"]);

    assert.strictEqual(value, undefined);
  });
});
