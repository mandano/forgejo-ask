import assert from "node:assert";
import { describe, it } from "node:test";
import CreateMarkdownParser from "./CreateMarkdownParser";

describe("ListReader", function () {
  const parser = new CreateMarkdownParser().run();

  it("reads a bullet list", function () {
    const blocks = parser.parseText("- a\n* b\n+ c");

    assert.deepStrictEqual(blocks, [
      {
        kind: "list",
        ordered: false,
        start: 1,
        items: [[{ kind: "paragraph", text: "a" }], [{ kind: "paragraph", text: "b" }], [{ kind: "paragraph", text: "c" }]],
      },
    ]);
  });

  it("reads a numbered list with its first number", function () {
    const blocks = parser.parseText("3. c\n4) d");

    assert.deepStrictEqual(blocks, [
      { kind: "list", ordered: true, start: 3, items: [[{ kind: "paragraph", text: "c" }], [{ kind: "paragraph", text: "d" }]] },
    ]);
  });

  it("nests an indented list in the item above it", function () {
    const blocks = parser.parseText("- a\n  - b");

    assert.deepStrictEqual(blocks, [
      {
        kind: "list",
        ordered: false,
        start: 1,
        items: [
          [
            { kind: "paragraph", text: "a" },
            { kind: "list", ordered: false, start: 1, items: [[{ kind: "paragraph", text: "b" }]] },
          ],
        ],
      },
    ]);
  });

  it("nests a bullet list under a numbered item indented by less than the number", function () {
    const blocks = parser.parseText("1. a\n  - b");

    const list = blocks[0];
    if (list === undefined || list.kind !== "list") {
      assert.fail("a list should be read");
    }

    const kinds = list.items.map((item) => item.map((block) => block.kind));
    assert.deepStrictEqual(kinds, [["paragraph", "list"]]);
  });

  it("keeps a code block inside an item", function () {
    const blocks = parser.parseText("- run:\n  ```\n  npm test\n  ```");

    assert.deepStrictEqual(blocks, [
      {
        kind: "list",
        ordered: false,
        start: 1,
        items: [
          [
            { kind: "paragraph", text: "run:" },
            { kind: "code", text: "npm test" },
          ],
        ],
      },
    ]);
  });

  it("keeps items separated by a blank line in one list", function () {
    const blocks = parser.parseText("- a\n\n- b");

    assert.strictEqual(blocks.length, 1);
  });

  it("ends at an unindented line after a blank line", function () {
    const blocks = parser.parseText("- a\n\nAfter.");

    assert.deepStrictEqual(blocks[1], { kind: "paragraph", text: "After." });
  });

  it("starts a new list when bullets change to numbers", function () {
    const blocks = parser.parseText("- a\n1. b");

    const kinds = blocks.map((block) => block.kind);
    assert.deepStrictEqual(kinds, ["list", "list"]);
  });

  it("doesn't take emphasis at the start of a line for a bullet", function () {
    const blocks = parser.parseText("*Note:* text");

    assert.deepStrictEqual(blocks, [{ kind: "paragraph", text: "*Note:* text" }]);
  });
});
