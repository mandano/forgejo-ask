import assert from "node:assert";
import { describe, it } from "node:test";
import CreateInlineParser from "./CreateInlineParser";

describe("LinkMatcher", function () {
  const parser = new CreateInlineParser().run();

  it("reads a link", function () {
    const nodes = parser.parse("[docs](https://example.org/a)");

    assert.deepStrictEqual(nodes, [{ kind: "link", href: "https://example.org/a", children: [{ kind: "text", text: "docs" }] }]);
  });

  it("drops the link title", function () {
    const nodes = parser.parse('[docs](https://example.org "Docs")');

    assert.deepStrictEqual(nodes, [{ kind: "link", href: "https://example.org/", children: [{ kind: "text", text: "docs" }] }]);
  });

  it("reads Markdown in the label", function () {
    const nodes = parser.parse("[`run`](https://example.org/)");

    assert.deepStrictEqual(nodes, [{ kind: "link", href: "https://example.org/", children: [{ kind: "code", text: "run" }] }]);
  });

  it("keeps parentheses inside the URL", function () {
    const nodes = parser.parse("[x](https://example.org/a_(b))");

    assert.deepStrictEqual(nodes, [{ kind: "link", href: "https://example.org/a_(b)", children: [{ kind: "text", text: "x" }] }]);
  });

  it("shows a javascript link as text", function () {
    const nodes = parser.parse("[click](javascript:alert(1))");

    const kinds = nodes.map((node) => node.kind);
    assert.strictEqual(kinds.includes("link"), false);
  });

  it("shows a relative link as text", function () {
    const nodes = parser.parse("[file](src/a.ts)");

    const kinds = nodes.map((node) => node.kind);
    assert.strictEqual(kinds.includes("link"), false);
  });

  it("leaves brackets without a target alone", function () {
    assert.deepStrictEqual(parser.parse("array[0]"), [{ kind: "text", text: "array[0]" }]);
  });
});
