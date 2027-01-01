import assert from "node:assert";
import { describe, it } from "node:test";
import FileQuestionRules from "../../src/http/FileQuestionRules";
import JsonFields from "../../src/http/JsonFields";

describe("FileQuestionRules", function () {
  const rules = new FileQuestionRules(new JsonFields());
  const right = { side: "right" as const, number: 3 };

  it("accepts a line question without diff fields", function () {
    assert.doesNotThrow(() => rules.check({}, "a.ts", right));
  });

  it("accepts a whole-file question", function () {
    assert.doesNotThrow(() => rules.check({}, "a.ts", undefined));
  });

  it("accepts empty diff fields", function () {
    assert.doesNotThrow(() => rules.check({ hunk: "", diff: "", diffTrimmed: false }, "a.ts", right));
  });

  it("accepts null diff fields", function () {
    assert.doesNotThrow(() => rules.check({ hunk: null, diff: null, diffTrimmed: null }, "a.ts", right));
  });

  it("rejects a question without a file", function () {
    assert.throws(() => rules.check({}, undefined, undefined), /filePath is required for a file target/);
  });

  it("rejects a line on the left side", function () {
    assert.throws(() => rules.check({}, "a.ts", { side: "left", number: 3 }), /line.side must be right for a file target/);
  });

  it("rejects a diff", function () {
    assert.throws(() => rules.check({ diff: "diff --git a/a.ts b/a.ts" }, "a.ts", right), /a file target sends no diff/);
  });

  it("rejects a hunk", function () {
    assert.throws(() => rules.check({ hunk: "@@ -1 +1 @@" }, "a.ts", right), /a file target sends no hunk/);
  });

  it("rejects a trimmed diff", function () {
    assert.throws(() => rules.check({ diffTrimmed: true }, "a.ts", right), /diffTrimmed must be false for a file target/);
  });

  it("rejects a diff that isn't a string", function () {
    assert.throws(() => rules.check({ diff: 1 }, "a.ts", right), /diff must be a string/);
  });
});
