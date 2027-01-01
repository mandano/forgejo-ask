import assert from "node:assert";
import { describe, it } from "node:test";
import CreateInlineParser from "./CreateInlineParser";

describe("EscapeMatcher", function () {
  const parser = new CreateInlineParser().run();

  it("shows an escaped star as text", function () {
    const nodes = parser.parse("\\*not emphasis\\*");

    const texts = nodes.map((node) => (node.kind === "text" ? node.text : node.kind));
    assert.strictEqual(texts.join(""), "*not emphasis*");
  });

  it("keeps a backslash before a letter", function () {
    assert.deepStrictEqual(parser.parse("C:\\temp"), [{ kind: "text", text: "C:\\temp" }]);
  });
});
