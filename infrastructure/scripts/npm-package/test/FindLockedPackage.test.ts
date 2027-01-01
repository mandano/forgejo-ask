import assert from "node:assert";
import { describe, it } from "node:test";
import FindLockedPackage from "../src/FindLockedPackage";

describe("FindLockedPackage", function () {
  const findLockedPackage = new FindLockedPackage({
    "node_modules/a": {},
    "node_modules/b": {},
    "node_modules/b/node_modules/a": {},
    "node_modules/@x/c": {},
  });

  it("finds a package at the top from a workspace", function () {
    assert.strictEqual(findLockedPackage.run("app/backend", "a"), "node_modules/a");
  });

  it("prefers the importing package's own copy", function () {
    assert.strictEqual(findLockedPackage.run("node_modules/b", "a"), "node_modules/b/node_modules/a");
  });

  it("finds the copy next to a nested package", function () {
    assert.strictEqual(findLockedPackage.run("node_modules/b/node_modules/d", "a"), "node_modules/b/node_modules/a");
  });

  it("finds a scoped package", function () {
    assert.strictEqual(findLockedPackage.run("node_modules/a", "@x/c"), "node_modules/@x/c");
  });

  it("returns none for an unknown package", function () {
    assert.strictEqual(findLockedPackage.run("node_modules/a", "z"), undefined);
  });
});
