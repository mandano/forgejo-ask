import assert from "node:assert";
import { describe, it } from "node:test";
import type DiffFileDto from "../../src/diff/DiffFileDto";
import DiffTrimmer from "../../src/diff/DiffTrimmer";

describe("DiffTrimmer", function () {
  const file: DiffFileDto = { oldPath: "a.ts", newPath: "a.ts", text: "file diff", hunks: [] };

  it("keeps a small diff whole", function () {
    const result = new DiffTrimmer(100).trim("full diff", file);

    assert.deepStrictEqual(result, { diff: "full diff", trimmed: false });
  });

  it("cuts a large diff down to the file", function () {
    const result = new DiffTrimmer(5).trim("full diff", file);

    assert.deepStrictEqual(result, { diff: "file diff", trimmed: true });
  });

  it("keeps a large diff when the file is not in it", function () {
    const result = new DiffTrimmer(5).trim("full diff", undefined);

    assert.deepStrictEqual(result, { diff: "full diff", trimmed: false });
  });
});
