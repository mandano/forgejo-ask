import assert from "node:assert";
import { describe, it } from "node:test";
import JsonFields from "../../src/http/JsonFields";
import LegacyPrTargetReader from "../../src/http/LegacyPrTargetReader";

describe("LegacyPrTargetReader", function () {
  const reader = new LegacyPrTargetReader(new JsonFields());

  it("reads pr, prTitle and prDescription as a PR target", function () {
    const target = reader.read({ pr: 2, prTitle: "T", prDescription: "D" });

    assert.deepStrictEqual(target, { kind: "pr", pr: 2, title: "T", description: "D" });
  });

  it("rejects a missing PR number", function () {
    assert.throws(() => reader.read({ prTitle: "T", prDescription: "D" }), /Error: pr must be a positive integer$/);
  });

  it("rejects a missing prTitle", function () {
    assert.throws(() => reader.read({ pr: 2, prDescription: "D" }), /prTitle must be a string/);
  });

  it("rejects a missing prDescription", function () {
    assert.throws(() => reader.read({ pr: 2, prTitle: "T" }), /prDescription must be a string/);
  });
});
