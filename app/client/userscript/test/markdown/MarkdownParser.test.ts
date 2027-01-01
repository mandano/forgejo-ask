import assert from "node:assert";
import { describe, it } from "node:test";
import CreateMarkdownParser from "./CreateMarkdownParser";

describe("MarkdownParser", function () {
  const parser = new CreateMarkdownParser().run();

  it("returns no blocks for empty text", function () {
    assert.deepStrictEqual(parser.parseText(""), []);
  });

  it("splits paragraphs at blank lines", function () {
    const blocks = parser.parseText("One.\n\nTwo.");

    assert.deepStrictEqual(blocks, [
      { kind: "paragraph", text: "One." },
      { kind: "paragraph", text: "Two." },
    ]);
  });

  it("reads Windows line endings", function () {
    const blocks = parser.parseText("# Title\r\nText");

    assert.deepStrictEqual(blocks, [
      { kind: "heading", level: 1, text: "Title" },
      { kind: "paragraph", text: "Text" },
    ]);
  });

  it("reads a mixed answer in order", function () {
    const blocks = parser.parseText("## Summary\nIt works.\n\n- a\n- b\n\n```ts\nx();\n```\n---");

    const kinds = blocks.map((block) => block.kind);
    assert.deepStrictEqual(kinds, ["heading", "paragraph", "list", "code", "rule"]);
  });
});
