import assert from "node:assert";
import { describe, it } from "node:test";
import CreateMarkdownParser from "./CreateMarkdownParser";

describe("TableReader", function () {
  const parser = new CreateMarkdownParser().run();

  it("reads the header and the rows", function () {
    const blocks = parser.parseText("| File | Change |\n|---|:---:|\n| a.ts | new |\n| b.ts | fixed |");

    assert.deepStrictEqual(blocks, [
      { kind: "table", header: ["File", "Change"], rows: [["a.ts", "new"], ["b.ts", "fixed"]] },
    ]);
  });

  it("reads a table without outer pipes", function () {
    const blocks = parser.parseText("a | b\n--|--\n1 | 2");

    assert.deepStrictEqual(blocks, [{ kind: "table", header: ["a", "b"], rows: [["1", "2"]] }]);
  });

  it("pads short rows and cuts long ones to the header", function () {
    const blocks = parser.parseText("| a | b |\n|---|---|\n| 1 |\n| 1 | 2 | 3 |");

    assert.deepStrictEqual(blocks, [{ kind: "table", header: ["a", "b"], rows: [["1", ""], ["1", "2"]] }]);
  });

  it("ends at a line without a pipe", function () {
    const blocks = parser.parseText("| a |\n|---|\n| 1 |\nAfter.");

    assert.deepStrictEqual(blocks[1], { kind: "paragraph", text: "After." });
  });

  it("needs the separator line", function () {
    const blocks = parser.parseText("a | b\n1 | 2");

    assert.deepStrictEqual(blocks, [{ kind: "paragraph", text: "a | b\n1 | 2" }]);
  });
});
