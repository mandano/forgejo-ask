import assert from "node:assert";
import { describe, it } from "node:test";
import FindLockedPackage from "../src/FindLockedPackage";
import type LockedPackagesDto from "../src/LockedPackagesDto";
import SelectRuntimePackages from "../src/SelectRuntimePackages";

describe("SelectRuntimePackages", function () {
  function select(packages: LockedPackagesDto): LockedPackagesDto {
    const findLockedPackage = new FindLockedPackage(packages);
    const selectRuntimePackages = new SelectRuntimePackages(packages, findLockedPackage);
    return selectRuntimePackages.run("app/backend", ["a"]);
  }

  it("takes what a package depends on and leaves the rest out", function () {
    const selected = select({ "node_modules/a": { dependencies: { b: "1" } }, "node_modules/b": {}, "node_modules/other": {} });

    assert.deepStrictEqual(Object.keys(selected).sort(), ["node_modules/a", "node_modules/b"]);
  });

  it("follows a circle once", function () {
    const selected = select({ "node_modules/a": { dependencies: { b: "1" } }, "node_modules/b": { dependencies: { a: "1" } } });

    assert.strictEqual(Object.keys(selected).length, 2);
  });

  it("takes optional packages, such as another platform's binary", function () {
    const selected = select({ "node_modules/a": { optionalDependencies: { b: "1" } }, "node_modules/b": { optional: true, os: ["darwin"] } });

    assert.deepStrictEqual(selected["node_modules/b"], { optional: true, os: ["darwin"] });
  });

  it("accepts an optional peer that isn't installed", function () {
    const selected = select({ "node_modules/a": { peerDependencies: { b: "1" }, peerDependenciesMeta: { b: { optional: true } } } });

    assert.deepStrictEqual(Object.keys(selected), ["node_modules/a"]);
  });

  it("refuses a missing dependency", function () {
    assert.throws(() => select({ "node_modules/a": { dependencies: { b: "1" } } }), /no b, which node_modules\/a needs/);
  });

  it("refuses an unknown package", function () {
    assert.throws(() => select({}), /has no a/);
  });

  it("turns `devOptional` into `optional`, so `--omit=dev` keeps the package", function () {
    const selected = select({ "node_modules/a": { version: "1.0.0", devOptional: true } });

    assert.deepStrictEqual(selected["node_modules/a"], { version: "1.0.0", optional: true });
  });

  it("refuses a linked workspace, which isn't on npm", function () {
    assert.throws(() => select({ "node_modules/a": { link: true } }), /can't go into the package/);
  });

  it("refuses a package installed in the workspace's own folder", function () {
    assert.throws(() => select({ "app/backend/node_modules/a": {} }), /can't go into the package/);
  });
});
