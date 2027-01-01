import assert from "node:assert";
import { describe, it } from "node:test";
import CommentFormFinder from "../../src/forgejo/CommentFormFinder";
import CreateCommentPage from "./CreateCommentPage";
import ForgejoCommentForms from "./ForgejoCommentForms";

describe("CommentFormFinder", function () {
  function setup(): { view: Window & typeof globalThis; finder: CommentFormFinder; forms: ForgejoCommentForms } {
    const view = new CreateCommentPage().run();
    return { view, finder: new CommentFormFinder(view), forms: new ForgejoCommentForms(view.document) };
  }

  function plus(view: Window & typeof globalThis, selector: string): HTMLElement {
    const button = view.document.querySelector(selector);
    if (!(button instanceof view.HTMLElement)) {
      throw new Error(`fixture should have ${selector}`);
    }
    return button;
  }

  it("finds no text box before the form is open", function () {
    const { view, finder } = setup();
    const button = plus(view, '[data-path="src/Greeter.ts"] [data-side="right"][data-idx="2"]');

    assert.strictEqual(finder.textarea(button, "right"), undefined);
  });

  it("finds no text box while the form is still loading", function () {
    const { view, finder } = setup();
    const button = plus(view, '[data-path="src/Greeter.ts"] [data-side="right"][data-idx="2"]');

    button.click();

    assert.strictEqual(finder.textarea(button, "right"), undefined);
  });

  it("finds the text box of a loaded form", function () {
    const { view, finder, forms } = setup();
    const button = plus(view, '[data-path="src/Greeter.ts"] [data-side="right"][data-idx="2"]');
    button.click();

    forms.respond();

    assert.ok(finder.textarea(button, "right") !== undefined);
  });

  it("takes the text box of the requested side in split view", function () {
    const { view, finder, forms } = setup();
    const left = plus(view, '[data-path="src/config.json"] [data-side="left"][data-idx="1"]');
    left.click();
    forms.respond();

    // Compare booleans: a failing diff of linkedom nodes is huge.
    assert.deepStrictEqual([finder.textarea(left, "left") !== undefined, finder.textarea(left, "right") === undefined], [true, true]);
  });

  it("finds the reply button of an existing conversation", function () {
    const { view, finder } = setup();
    const button = plus(view, '[data-path="src/Greeter.ts"] [data-side="right"][data-idx="3"]');

    assert.strictEqual(finder.replyButton(button, "right")?.textContent, "Reply");
  });

  it("finds no reply button on a line without conversation", function () {
    const { view, finder } = setup();
    const button = plus(view, '[data-path="src/Greeter.ts"] [data-side="right"][data-idx="2"]');

    assert.strictEqual(finder.replyButton(button, "right"), undefined);
  });
});
