import assert from "node:assert";
import { describe, it } from "node:test";
import MatchPattern from "../../src/browser/MatchPattern";

describe("MatchPattern", function () {
  const pattern = new MatchPattern();
  const filesPattern = "http://127.0.0.1:3100/*/*/pulls/*/files*";

  it("matches a PR's files page", function () {
    assert.strictEqual(pattern.matches(filesPattern, "http://127.0.0.1:3100/e2e/demo/pulls/1/files"), true);
  });

  it("matches the files page with a query", function () {
    assert.strictEqual(pattern.matches(filesPattern, "http://127.0.0.1:3100/e2e/demo/pulls/1/files?style=split"), true);
  });

  it("doesn't match the PR's conversation page", function () {
    assert.strictEqual(pattern.matches(filesPattern, "http://127.0.0.1:3100/e2e/demo/pulls/1"), false);
  });

  it("doesn't match another port", function () {
    assert.strictEqual(pattern.matches(filesPattern, "http://127.0.0.1:3101/e2e/demo/pulls/1/files"), false);
  });

  it("treats a dot as a dot", function () {
    assert.strictEqual(pattern.matches(filesPattern, "http://127a0a0a1:3100/e2e/demo/pulls/1/files"), false);
  });

  it("anchors the pattern at both ends", function () {
    assert.strictEqual(pattern.matches("http://127.0.0.1:3100/*/*/commit/*", "https://example.invalid/?http://127.0.0.1:3100/a/b/commit/c"), false);
  });
});
