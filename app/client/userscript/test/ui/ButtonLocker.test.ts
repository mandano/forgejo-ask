import assert from "node:assert";
import { beforeEach, describe, it } from "node:test";
import { parseHTML } from "linkedom";
import AskButtons from "../../src/ui/AskButtons";
import ButtonLocker from "../../src/ui/ButtonLocker";
import PageAskButton from "../../src/ui/PageAskButton";

describe("ButtonLocker", function () {
  let document: Document;
  let locker: ButtonLocker;

  beforeEach(function () {
    const html = `<button class="${PageAskButton.BUTTON_CLASS}"></button><button id="forgejo"></button>
      <div id="diff"><button class="${AskButtons.BUTTON_CLASS}"></button><button class="${AskButtons.FILE_BUTTON_CLASS}"></button></div>`;
    document = parseHTML(`<html><body>${html}</body></html>`).document;
    locker = new ButtonLocker(document, "why");
  });

  function diff(): Element {
    const root = document.querySelector("#diff");
    if (root === null) {
      throw new Error("the fixture should have a diff");
    }

    return root;
  }

  it("locks the line and file buttons below a root", function () {
    locker.lock(diff());

    assert.strictEqual(document.querySelectorAll(`.${ButtonLocker.LOCKED_CLASS}`).length, 2);
  });

  it("marks a locked button as disabled for assistive technology", function () {
    locker.lock(diff());

    const button = document.querySelector(`.${AskButtons.BUTTON_CLASS}`);
    assert.strictEqual(button === null ? "" : button.getAttribute("aria-disabled"), "true");
  });

  it("keeps a locked button clickable", function () {
    locker.lock(diff());

    const button = document.querySelector(`.${AskButtons.BUTTON_CLASS}`);
    assert.strictEqual(button === null ? true : button.hasAttribute("disabled"), false);
  });

  it("says why in a locked button's tooltip", function () {
    locker.lock(diff());

    const button = document.querySelector(`.${AskButtons.BUTTON_CLASS}`);
    assert.strictEqual(button === null ? "" : button.getAttribute("title"), "why");
  });

  it("locks the page button too when it locks all", function () {
    locker.lockAll();

    assert.strictEqual(document.querySelectorAll(`.${ButtonLocker.LOCKED_CLASS}`).length, 3);
  });

  it("removes only the script's buttons", function () {
    locker.lockAll();

    locker.removeAll();

    const ids = Array.from(document.querySelectorAll("button"), (button) => button.id);
    assert.deepStrictEqual(ids, ["forgejo"]);
  });
});
