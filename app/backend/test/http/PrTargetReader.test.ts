import assert from "node:assert";
import { describe, it } from "node:test";
import JsonFields from "../../src/http/JsonFields";
import PrTargetReader from "../../src/http/PrTargetReader";

describe("PrTargetReader", function () {
  const reader = new PrTargetReader(new JsonFields());

  it("reads the PR, its title and its description", function () {
    const target = reader.read({ kind: "pr", pr: 3, title: "T", description: "D" });

    assert.deepStrictEqual(target, { kind: "pr", pr: 3, title: "T", description: "D" });
  });

  it("drops other fields", function () {
    const target = reader.read({ kind: "pr", pr: 3, title: "T", description: "D", sha: "x" });

    assert.strictEqual("sha" in target, false);
  });

  it("rejects a PR number that isn't a positive integer", function () {
    assert.throws(() => reader.read({ kind: "pr", pr: "3", title: "T", description: "D" }), /target.pr must be a positive integer/);
  });

  it("rejects a missing title", function () {
    assert.throws(() => reader.read({ kind: "pr", pr: 3, description: "D" }), /target.title must be a string/);
  });

  it("rejects a missing description", function () {
    assert.throws(() => reader.read({ kind: "pr", pr: 3, title: "T" }), /target.description must be a string/);
  });
});
