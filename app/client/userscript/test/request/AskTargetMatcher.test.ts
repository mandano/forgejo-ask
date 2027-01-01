import assert from "node:assert";
import { describe, it } from "node:test";
import AskTargetMatcher from "../../src/request/AskTargetMatcher";

describe("AskTargetMatcher", function () {
  const matcher = new AskTargetMatcher();
  const line = { filePath: "a.ts", line: { side: "right" as const, number: 3 } };

  it("matches the same line", function () {
    assert.strictEqual(matcher.matches(line, { filePath: "a.ts", line: { side: "right", number: 3 } }), true);
  });

  it("tells the sides apart", function () {
    assert.strictEqual(matcher.matches(line, { filePath: "a.ts", line: { side: "left", number: 3 } }), false);
  });

  it("tells a line from its file", function () {
    assert.strictEqual(matcher.matches(line, { filePath: "a.ts" }), false);
  });

  it("matches two file targets", function () {
    assert.strictEqual(matcher.matches({ filePath: "a.ts" }, { filePath: "a.ts" }), true);
  });

  it("tells an orphan from the line it used to be on", function () {
    assert.strictEqual(matcher.matches(line, { ...line, orphaned: true }), false);
  });

  it("matches the same orphan", function () {
    assert.strictEqual(matcher.matches({ ...line, orphaned: true }, { ...line, orphaned: true }), true);
  });

  it("tells files apart", function () {
    assert.strictEqual(matcher.matches({ filePath: "a.ts" }, { filePath: "b.ts" }), false);
  });
});
