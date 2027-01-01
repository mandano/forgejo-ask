import assert from "node:assert";
import { describe, it } from "node:test";
import LineRelocator from "../../src/threads/LineRelocator";

describe("LineRelocator", function () {
  const relocator = new LineRelocator();
  const content = { text: "return name;", before: ["greet() {"], after: ["}"] };

  it("keeps a line that still says the same", function () {
    const lines = new Map([
      [4, "return name;"],
      [9, "return name;"],
    ]);

    assert.strictEqual(relocator.locate(lines, content, 4), 4);
  });

  it("follows a line that moved", function () {
    const lines = new Map([
      [4, "// new comment"],
      [7, "return name;"],
    ]);

    assert.strictEqual(relocator.locate(lines, content, 4), 7);
  });

  it("ignores changed indentation", function () {
    const lines = new Map([[6, "    return name;"]]);

    assert.strictEqual(relocator.locate(lines, content, 4), 6);
  });

  it("picks the candidate with matching context", function () {
    const lines = new Map([
      [5, "return name;"],
      [20, "greet() {"],
      [21, "return name;"],
      [22, "}"],
    ]);

    assert.strictEqual(relocator.locate(lines, content, 4), 21);
  });

  it("breaks a tie with the nearest candidate", function () {
    const lines = new Map([
      [9, "greet() {"],
      [10, "return name;"],
      [29, "greet() {"],
      [30, "return name;"],
    ]);

    assert.strictEqual(relocator.locate(lines, content, 25), 30);
  });

  it("finds nothing when the text is gone", function () {
    const lines = new Map([[4, "return other;"]]);

    assert.strictEqual(relocator.locate(lines, content, 4), undefined);
  });

  it("finds nothing among candidates without matching context", function () {
    const lines = new Map([
      [5, "return name;"],
      [15, "return name;"],
    ]);

    assert.strictEqual(relocator.locate(lines, content, 4), undefined);
  });
});
