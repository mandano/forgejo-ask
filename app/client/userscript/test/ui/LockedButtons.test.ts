import assert from "node:assert";
import { describe, it } from "node:test";
import { parseHTML } from "linkedom";
import AskButtons from "../../src/ui/AskButtons";
import ButtonLocker from "../../src/ui/ButtonLocker";
import LockedButtons from "../../src/ui/LockedButtons";

describe("LockedButtons", function () {
  it("locks the buttons it adds", function () {
    const { document } = parseHTML("<html><body></body></html>");
    const decorator = {
      decorate: function (root: Element): void {
        const button = document.createElement("button");
        button.className = AskButtons.BUTTON_CLASS;
        root.append(button);
      },
    };
    const buttons = new LockedButtons(decorator, new ButtonLocker(document, "why"));

    buttons.decorate(document.body);

    assert.strictEqual(document.querySelectorAll(`.${ButtonLocker.LOCKED_CLASS}`).length, 1);
  });
});
