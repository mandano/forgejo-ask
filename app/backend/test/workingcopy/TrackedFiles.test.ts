import assert from "node:assert";
import { describe, it } from "node:test";
import TrackedFiles from "../../src/workingcopy/TrackedFiles";

describe("TrackedFiles", function () {
  const tracked = new TrackedFiles(["README.md", "src/app/main.ts"]);

  it("has a tracked file", function () {
    assert.strictEqual(tracked.hasFile("src/app/main.ts"), true);
  });

  it("doesn't have an untracked file", function () {
    assert.strictEqual(tracked.hasFile(".env"), false);
  });

  it("doesn't count a folder as a file", function () {
    assert.strictEqual(tracked.hasFile("src"), false);
  });

  it("has every folder above a tracked file", function () {
    assert.deepStrictEqual([tracked.hasFolder("src"), tracked.hasFolder("src/app")], [true, true]);
  });

  it("has the top folder", function () {
    assert.strictEqual(tracked.hasFolder(""), true);
  });

  it("doesn't have a folder without tracked files", function () {
    assert.strictEqual(tracked.hasFolder("node_modules"), false);
  });

  it("doesn't count a file as a folder", function () {
    assert.strictEqual(tracked.hasFolder("README.md"), false);
  });
});
