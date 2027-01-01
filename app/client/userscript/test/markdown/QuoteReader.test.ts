import assert from "node:assert";
import { describe, it } from "node:test";
import CreateMarkdownParser from "./CreateMarkdownParser";

describe("QuoteReader", function () {
  const parser = new CreateMarkdownParser().run();

  it("joins consecutive quoted lines", function () {
    const blocks = parser.parseText("> one\n> two");

    assert.deepStrictEqual(blocks, [{ kind: "quote", blocks: [{ kind: "paragraph", text: "one\ntwo" }] }]);
  });

  it("reads Markdown inside the quote", function () {
    const blocks = parser.parseText("> - a");

    assert.deepStrictEqual(blocks, [
      { kind: "quote", blocks: [{ kind: "list", ordered: false, start: 1, items: [[{ kind: "paragraph", text: "a" }]] }] },
    ]);
  });

  it("ends at the first unquoted line", function () {
    const blocks = parser.parseText("> quoted\nAfter.");

    assert.deepStrictEqual(blocks[1], { kind: "paragraph", text: "After." });
  });
});
