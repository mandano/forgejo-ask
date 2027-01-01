import assert from "node:assert";
import { describe, it } from "node:test";
import CreateMarkdownParser from "./CreateMarkdownParser";

describe("HeadingReader", function () {
  const parser = new CreateMarkdownParser().run();

  it("reads the level", function () {
    const blocks = parser.parseText("### Risks");

    assert.deepStrictEqual(blocks, [{ kind: "heading", level: 3, text: "Risks" }]);
  });

  it("drops closing hashes", function () {
    const blocks = parser.parseText("## Risks ##");

    assert.deepStrictEqual(blocks, [{ kind: "heading", level: 2, text: "Risks" }]);
  });

  it("keeps a hash that is part of a word", function () {
    const blocks = parser.parseText("# About C#");

    assert.deepStrictEqual(blocks, [{ kind: "heading", level: 1, text: "About C#" }]);
  });

  it("needs a space after the hashes", function () {
    const blocks = parser.parseText("#123 is the issue");

    assert.deepStrictEqual(blocks, [{ kind: "paragraph", text: "#123 is the issue" }]);
  });

  it("stops at six levels", function () {
    const blocks = parser.parseText("####### seven");

    assert.deepStrictEqual(blocks, [{ kind: "paragraph", text: "####### seven" }]);
  });
});
