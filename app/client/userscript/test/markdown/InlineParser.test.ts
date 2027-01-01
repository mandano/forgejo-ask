import assert from "node:assert";
import { describe, it } from "node:test";
import CreateInlineParser from "./CreateInlineParser";

describe("InlineParser", function () {
  const parser = new CreateInlineParser().run();

  it("returns plain text as one node", function () {
    assert.deepStrictEqual(parser.parse("just text"), [{ kind: "text", text: "just text" }]);
  });

  it("returns nothing for empty text", function () {
    assert.deepStrictEqual(parser.parse(""), []);
  });

  it("keeps the text around a match", function () {
    const nodes = parser.parse("call `run()` now");

    assert.deepStrictEqual(nodes, [
      { kind: "text", text: "call " },
      { kind: "code", text: "run()" },
      { kind: "text", text: " now" },
    ]);
  });

  it("nests emphasis in strong text", function () {
    const nodes = parser.parse("**very *much***");

    assert.deepStrictEqual(nodes, [{ kind: "strong", children: [{ kind: "text", text: "very " }, { kind: "emphasis", children: [{ kind: "text", text: "much" }] }] }]);
  });
});
