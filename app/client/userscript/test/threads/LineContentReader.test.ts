import assert from "node:assert";
import { describe, it } from "node:test";
import LineContentReader from "../../src/threads/LineContentReader";

describe("LineContentReader", function () {
  const reader = new LineContentReader();
  const lines = new Map([
    [1, "a"],
    [2, "b"],
    [3, "c"],
    [4, "d"],
    [5, "e"],
    [6, "f"],
    [7, "g"],
    [8, "h"],
    [20, "x"],
  ]);

  it("reads the line with three lines of context each way, nearest first", function () {
    const content = reader.read(lines, 5);

    assert.deepStrictEqual(content, { text: "e", before: ["d", "c", "b"], after: ["f", "g", "h"] });
  });

  it("stops at the start of the file", function () {
    const content = reader.read(lines, 2);
    if (content === undefined) {
      assert.fail("line 2 should be read");
    }

    assert.deepStrictEqual(content.before, ["a"]);
  });

  it("stops at a line the diff doesn't show", function () {
    const content = reader.read(lines, 20);
    if (content === undefined) {
      assert.fail("line 20 should be read");
    }

    assert.deepStrictEqual([content.before, content.after], [[], []]);
  });

  it("reads nothing for a line outside the diff", function () {
    assert.strictEqual(reader.read(lines, 15), undefined);
  });
});
