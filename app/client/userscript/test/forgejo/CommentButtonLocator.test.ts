import assert from "node:assert";
import { describe, it } from "node:test";
import CommentButtonLocator from "../../src/forgejo/CommentButtonLocator";
import DiffRowReader from "../../src/forgejo/DiffRowReader";
import CreateCommentPage from "./CreateCommentPage";
import CreateDiffPage from "./CreateDiffPage";

describe("CommentButtonLocator", function () {
  const view = new CreateCommentPage().run();
  const locator = new CommentButtonLocator(view, new DiffRowReader());

  it("finds the button of an added line", function () {
    const button = locator.find("src/Greeter.ts", { side: "right", number: 2 });
    if (button === undefined) {
      assert.fail("the button should be found");
    }

    assert.strictEqual(button.closest("tr")?.getAttribute("data-line-type"), "add");
  });

  it("finds the button of a deleted line by its old number", function () {
    const button = locator.find("src/Greeter.ts", { side: "left", number: 2 });
    if (button === undefined) {
      assert.fail("the button should be found");
    }

    assert.strictEqual(button.closest("tr")?.getAttribute("data-line-type"), "del");
  });

  it("finds the left button of a split view row", function () {
    const button = locator.find("src/config.json", { side: "left", number: 1 });
    if (button === undefined) {
      assert.fail("the button should be found");
    }

    assert.strictEqual(button.closest("td")?.classList.contains("lines-code-old"), true);
  });

  it("does not take a line of another file", function () {
    assert.strictEqual(locator.find("src/Other.ts", { side: "right", number: 2 }), undefined);
  });

  it("finds nothing for a line that isn't on the page", function () {
    assert.strictEqual(locator.find("src/Greeter.ts", { side: "right", number: 40 }), undefined);
  });

  it("finds nothing when signed out (no + buttons)", function () {
    const signedOut = new CreateDiffPage().run().defaultView;
    if (signedOut === null) {
      assert.fail("the page should have a window");
    }
    const signedOutLocator = new CommentButtonLocator(signedOut, new DiffRowReader());

    assert.strictEqual(signedOutLocator.find("src/Greeter.ts", { side: "right", number: 2 }), undefined);
  });
});
