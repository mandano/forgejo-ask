import assert from "node:assert";
import { describe, it } from "node:test";
import LineIndent from "../../src/markdown/LineIndent";

describe("LineIndent", function () {
  it("measures the leading spaces", function () {
    assert.strictEqual(LineIndent.width("   a"), 3);
  });

  it("measures no indent for a line without one", function () {
    assert.strictEqual(LineIndent.width("a  "), 0);
  });

  it("strips the given number of spaces", function () {
    assert.strictEqual(LineIndent.strip("    a", 2), "  a");
  });

  it("strips no more than the line has", function () {
    assert.strictEqual(LineIndent.strip(" a", 4), "a");
  });
});
