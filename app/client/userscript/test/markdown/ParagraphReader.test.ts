import assert from "node:assert";
import { describe, it } from "node:test";
import CreateMarkdownParser from "./CreateMarkdownParser";

describe("ParagraphReader", function () {
  const parser = new CreateMarkdownParser().run();

  it("keeps line breaks inside a paragraph", function () {
    const blocks = parser.parseText("First line\nsecond line");

    assert.deepStrictEqual(blocks, [{ kind: "paragraph", text: "First line\nsecond line" }]);
  });

  it("trims each line", function () {
    const blocks = parser.parseText("  indented  \n  text");

    assert.deepStrictEqual(blocks, [{ kind: "paragraph", text: "indented\ntext" }]);
  });

  it("ends where a list starts", function () {
    const blocks = parser.parseText("Changes:\n- a");

    const kinds = blocks.map((block) => block.kind);
    assert.deepStrictEqual(kinds, ["paragraph", "list"]);
  });

  it("ends where a code fence starts", function () {
    const blocks = parser.parseText("Try:\n```\nx\n```");

    const kinds = blocks.map((block) => block.kind);
    assert.deepStrictEqual(kinds, ["paragraph", "code"]);
  });
});
