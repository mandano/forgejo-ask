import assert from "node:assert";
import { describe, it } from "node:test";
import DiffFileFinder from "../../src/diff/DiffFileFinder";
import type DiffFileDto from "../../src/diff/DiffFileDto";

describe("DiffFileFinder", function () {
  const finder = new DiffFileFinder();
  const renamed: DiffFileDto = { oldPath: "old.ts", newPath: "new.ts", text: "r", hunks: [] };
  const deleted: DiffFileDto = { oldPath: "gone.ts", newPath: undefined, text: "d", hunks: [] };
  const files = [renamed, deleted];

  it("finds a file by its new path", function () {
    assert.strictEqual(finder.find(files, "new.ts"), renamed);
  });

  it("finds a deleted file by its old path", function () {
    assert.strictEqual(finder.find(files, "gone.ts"), deleted);
  });

  it("returns undefined for an unknown path", function () {
    assert.strictEqual(finder.find(files, "other.ts"), undefined);
  });
});
