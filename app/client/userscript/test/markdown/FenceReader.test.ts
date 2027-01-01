import assert from "node:assert";
import { describe, it } from "node:test";
import CreateMarkdownParser from "./CreateMarkdownParser";

describe("FenceReader", function () {
  const parser = new CreateMarkdownParser().run();

  it("keeps the code as it is", function () {
    const blocks = parser.parseText("```ts\nif (a) {\n  **b**;\n}\n```");

    assert.deepStrictEqual(blocks, [{ kind: "code", text: "if (a) {\n  **b**;\n}" }]);
  });

  it("keeps blank lines inside the code", function () {
    const blocks = parser.parseText("```\na\n\nb\n```");

    assert.deepStrictEqual(blocks, [{ kind: "code", text: "a\n\nb" }]);
  });

  it("runs to the end while the closing fence hasn't arrived", function () {
    const blocks = parser.parseText("```\nstill streaming");

    assert.deepStrictEqual(blocks, [{ kind: "code", text: "still streaming" }]);
  });

  it("closes only with the same fence character", function () {
    const blocks = parser.parseText("~~~\n```\n~~~");

    assert.deepStrictEqual(blocks, [{ kind: "code", text: "```" }]);
  });

  it("needs a closing fence at least as long as the opening one", function () {
    const blocks = parser.parseText("````\n```\n````");

    assert.deepStrictEqual(blocks, [{ kind: "code", text: "```" }]);
  });

  it("removes the opening fence's indent from the code", function () {
    const blocks = parser.parseText("  ```\n  a\n    b\n  ```");

    assert.deepStrictEqual(blocks, [{ kind: "code", text: "a\n  b" }]);
  });

  it("continues after the closing fence", function () {
    const blocks = parser.parseText("```\na\n```\nAfter.");

    assert.deepStrictEqual(blocks[1], { kind: "paragraph", text: "After." });
  });
});
