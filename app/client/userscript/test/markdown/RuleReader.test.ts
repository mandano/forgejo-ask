import assert from "node:assert";
import { describe, it } from "node:test";
import CreateMarkdownParser from "./CreateMarkdownParser";

describe("RuleReader", function () {
  const parser = new CreateMarkdownParser().run();

  it("reads three dashes", function () {
    assert.deepStrictEqual(parser.parseText("---"), [{ kind: "rule" }]);
  });

  it("reads spaced stars", function () {
    assert.deepStrictEqual(parser.parseText("* * *"), [{ kind: "rule" }]);
  });

  it("needs the same character throughout", function () {
    const blocks = parser.parseText("-*-");

    assert.deepStrictEqual(blocks, [{ kind: "paragraph", text: "-*-" }]);
  });
});
