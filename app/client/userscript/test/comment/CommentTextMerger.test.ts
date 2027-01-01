import assert from "node:assert";
import { describe, it } from "node:test";
import CommentTextMerger from "../../src/comment/CommentTextMerger";

describe("CommentTextMerger", function () {
  const merger = new CommentTextMerger();

  it("fills an empty box with the draft", function () {
    assert.strictEqual(merger.merge("", "Draft."), "Draft.");
  });

  it("treats whitespace as empty", function () {
    assert.strictEqual(merger.merge(" \n ", "Draft."), "Draft.");
  });

  it("keeps typed text and adds the draft after a blank line", function () {
    assert.strictEqual(merger.merge("Mine.\n", "Draft."), "Mine.\n\nDraft.");
  });
});
