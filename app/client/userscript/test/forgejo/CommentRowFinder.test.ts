import assert from "node:assert";
import { describe, it } from "node:test";
import CommentRowFinder from "../../src/forgejo/CommentRowFinder";
import StubBoundingBox from "../ui/StubBoundingBox";
import CreateCommentPage from "./CreateCommentPage";

describe("CommentRowFinder", function () {
  const finder = new CommentRowFinder();

  function element(document: Document, selector: string): Element {
    const found = document.querySelector(selector);
    if (found === null) {
      assert.fail(`fixture should have ${selector}`);
    }
    return found;
  }

  function setup(): { document: Document; commentRow: Element } {
    const document = new CreateCommentPage().run().document;
    return { document, commentRow: element(document, "tr.add-comment") };
  }

  it("finds the comment row below a code row", function () {
    const { document, commentRow } = setup();
    const button = element(document, '[data-path="src/Greeter.ts"] [data-side="right"][data-idx="3"]');
    const codeRow = button.closest("tr");
    if (codeRow === null) {
      assert.fail("the button should be in a row");
    }

    assert.ok(finder.below(codeRow) === commentRow);
  });

  it("finds none below a code row followed by another code row", function () {
    const { document } = setup();
    const codeRow = element(document, "tr[data-line-type=same]");

    assert.ok(finder.below(codeRow) === undefined);
  });

  it("finds the row a + button opens its form in", function () {
    const { document, commentRow } = setup();
    const button = element(document, '[data-path="src/Greeter.ts"] [data-side="right"][data-idx="3"]');

    assert.ok(finder.openedBy(button) === commentRow);
  });

  it("finds the row a Reply button is in", function () {
    const { document, commentRow } = setup();
    const button = element(document, "button.comment-form-reply");

    assert.ok(finder.openedBy(button) === commentRow);
  });

  it("takes a form without a layout box as hidden", function () {
    const { commentRow } = setup();

    assert.strictEqual(finder.hasShownForm(commentRow), false);
  });

  it("takes a form with a layout box as shown", function () {
    const { document, commentRow } = setup();
    new StubBoundingBox().run(element(document, "form.comment-form"), 100, 0, 900, 200);

    assert.strictEqual(finder.hasShownForm(commentRow), true);
  });
});
