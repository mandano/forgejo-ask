import assert from "node:assert";
import { describe, it } from "node:test";
import CreateInlineParser from "./CreateInlineParser";

describe("CodeSpanMatcher", function () {
  const parser = new CreateInlineParser().run();

  it("keeps Markdown inside a code span as text", function () {
    assert.deepStrictEqual(parser.parse("`**a**`"), [{ kind: "code", text: "**a**" }]);
  });

  it("allows a backtick inside a double-backtick span", function () {
    assert.deepStrictEqual(parser.parse("`` a`b ``"), [{ kind: "code", text: "a`b" }]);
  });

  it("shows an unclosed backtick as text", function () {
    assert.deepStrictEqual(parser.parse("a ` b"), [{ kind: "text", text: "a " }, { kind: "text", text: "`" }, { kind: "text", text: " b" }]);
  });

  it("turns line breaks into spaces", function () {
    assert.deepStrictEqual(parser.parse("`a\nb`"), [{ kind: "code", text: "a b" }]);
  });
});
