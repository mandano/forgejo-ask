import assert from "node:assert";
import { describe, it } from "node:test";
import type DiffFileDto from "../../src/diff/DiffFileDto";
import PrDiffTrimmer from "../../src/diff/PrDiffTrimmer";

describe("PrDiffTrimmer", function () {
  const small: DiffFileDto = { oldPath: "a.ts", newPath: "a.ts", text: "aaaa", hunks: [] };
  const large: DiffFileDto = { oldPath: "b.ts", newPath: "b.ts", text: "bbbbbbbbbbbb", hunks: [] };
  const other: DiffFileDto = { oldPath: "c.ts", newPath: "c.ts", text: "cccc", hunks: [] };
  const fullDiff = "aaaa\nbbbbbbbbbbbb\ncccc";

  it("keeps a small diff whole", function () {
    const result = new PrDiffTrimmer(100).trim(fullDiff, [small, large, other]);

    assert.deepStrictEqual(result, { diff: fullDiff, trimmed: false });
  });

  it("keeps the files that fit, skipping one that is too large", function () {
    const result = new PrDiffTrimmer(10).trim(fullDiff, [small, large, other]);

    assert.deepStrictEqual(result, { diff: "aaaa\ncccc", trimmed: true });
  });

  it("counts the separator between files", function () {
    const result = new PrDiffTrimmer(8).trim(fullDiff, [small, large, other]);

    assert.deepStrictEqual(result, { diff: "aaaa", trimmed: true });
  });

  it("sends an empty diff when no file fits", function () {
    const result = new PrDiffTrimmer(3).trim(fullDiff, [small, large, other]);

    assert.deepStrictEqual(result, { diff: "", trimmed: true });
  });
});
