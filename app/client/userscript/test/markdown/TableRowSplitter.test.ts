import assert from "node:assert";
import { describe, it } from "node:test";
import TableRowSplitter from "../../src/markdown/TableRowSplitter";

describe("TableRowSplitter", function () {
  const splitter = new TableRowSplitter();

  it("splits at pipes and trims the cells", function () {
    assert.deepStrictEqual(splitter.split("| a |  b  |"), ["a", "b"]);
  });

  it("keeps an escaped pipe in the cell", function () {
    assert.deepStrictEqual(splitter.split("| a \\| b | c |"), ["a | b", "c"]);
  });

  it("keeps a pipe inside a code span", function () {
    assert.deepStrictEqual(splitter.split("| `a || b` | c |"), ["`a || b`", "c"]);
  });

  it("keeps empty cells", function () {
    assert.deepStrictEqual(splitter.split("| | b |"), ["", "b"]);
  });
});
