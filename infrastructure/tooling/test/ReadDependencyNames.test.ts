import assert from "node:assert";
import { describe, it } from "node:test";
import ReadDependencyNames from "./ReadDependencyNames";

describe("ReadDependencyNames", function () {
  const read = new ReadDependencyNames();

  it("reads the names from dependencies and devDependencies", function () {
    const names = read.run({ dependencies: { openai: "^7" }, devDependencies: { "@forgejo-ask/shared": "*" } });

    assert.deepStrictEqual(names, new Set(["openai", "@forgejo-ask/shared"]));
  });

  it("returns none for a manifest without dependencies", function () {
    const names = read.run({ name: "@forgejo-ask/shared" });

    assert.deepStrictEqual(names, new Set());
  });

  it("ignores a dependencies field that isn't an object", function () {
    const names = read.run({ dependencies: "openai" });

    assert.deepStrictEqual(names, new Set());
  });

  it("returns none for a manifest that is null", function () {
    const names = read.run(null);

    assert.deepStrictEqual(names, new Set());
  });
});
