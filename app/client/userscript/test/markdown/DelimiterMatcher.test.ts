import assert from "node:assert";
import { describe, it } from "node:test";
import CreateInlineParser from "./CreateInlineParser";

describe("DelimiterMatcher", function () {
  const parser = new CreateInlineParser().run();

  it("reads strong text", function () {
    assert.deepStrictEqual(parser.parse("**bold**"), [{ kind: "strong", children: [{ kind: "text", text: "bold" }] }]);
  });

  it("reads emphasis", function () {
    assert.deepStrictEqual(parser.parse("*soft*"), [{ kind: "emphasis", children: [{ kind: "text", text: "soft" }] }]);
  });

  it("reads underscore emphasis between words", function () {
    const nodes = parser.parse("a _b_ c");

    assert.deepStrictEqual(nodes[1], { kind: "emphasis", children: [{ kind: "text", text: "b" }] });
  });

  it("leaves underscores inside a name alone", function () {
    assert.deepStrictEqual(parser.parse("snake_case_name"), [{ kind: "text", text: "snake_case_name" }]);
  });

  it("leaves a star followed by a space alone", function () {
    assert.deepStrictEqual(parser.parse("2 * 3 * 4"), [{ kind: "text", text: "2 * 3 * 4" }]);
  });

  it("leaves an unclosed delimiter as text", function () {
    assert.deepStrictEqual(parser.parse("**half"), [{ kind: "text", text: "**half" }]);
  });

  it("finds the closing star past a strong run inside", function () {
    const nodes = parser.parse("*a **b** c*");

    const kinds = nodes.map((node) => node.kind);
    assert.deepStrictEqual(kinds, ["emphasis"]);
  });
});
