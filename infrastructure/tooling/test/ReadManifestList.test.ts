import assert from "node:assert";
import { describe, it } from "node:test";
import ReadManifestList from "./ReadManifestList";

describe("ReadManifestList", function () {
  const read = new ReadManifestList();

  it("reads a list of strings", function () {
    const value = read.run({ workspaces: ["shared", "backend"] }, "workspaces");

    assert.deepStrictEqual(value, ["shared", "backend"]);
  });

  it("returns undefined for a missing key", function () {
    const value = read.run({}, "workspaces");

    assert.strictEqual(value, undefined);
  });

  it("returns undefined for a value that is not a list", function () {
    const value = read.run({ workspaces: "shared" }, "workspaces");

    assert.strictEqual(value, undefined);
  });

  it("returns undefined for a list with a value that is not a string", function () {
    const value = read.run({ workspaces: ["shared", 1] }, "workspaces");

    assert.strictEqual(value, undefined);
  });

  it("returns undefined for a manifest that is null", function () {
    const value = read.run(null, "workspaces");

    assert.strictEqual(value, undefined);
  });
});
