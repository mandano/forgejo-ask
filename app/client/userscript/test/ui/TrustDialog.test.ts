import assert from "node:assert";
import { beforeEach, describe, it } from "node:test";
import { parseHTML } from "linkedom";
import TrustDialog from "../../src/ui/TrustDialog";
import TrustDialogBuilder from "../../src/ui/TrustDialogBuilder";
import DispatchClick from "./DispatchClick";
import DispatchUserClick from "./DispatchUserClick";
import ModalHost from "./ModalHost";
import TrustDialogListener from "./TrustDialogListener";

describe("TrustDialog", function () {
  const userClick = new DispatchUserClick();
  const scriptClick = new DispatchClick();
  let document: Document;
  let listener: TrustDialogListener;
  let dialog: TrustDialog;

  beforeEach(function () {
    document = parseHTML("<html><body></body></html>").document;
    listener = new TrustDialogListener();
    dialog = new TrustDialog(document, new ModalHost(document), new TrustDialogBuilder(document), "https://codeberg.org");
    dialog.listen(listener);
    dialog.open();
  });

  function button(label: string): Element {
    for (const candidate of document.querySelectorAll("button")) {
      if (candidate.textContent === label) {
        return candidate;
      }
    }

    throw new Error(`the dialog should have the button ${label}`);
  }

  it("opens once", function () {
    dialog.open();

    assert.strictEqual(document.querySelectorAll(".test-modal-host").length, 1);
  });

  it("reports Trust", function () {
    userClick.run(button("Trust"));

    assert.deepStrictEqual(listener.choices, ["trust"]);
  });

  it("closes on Trust", function () {
    userClick.run(button("Trust"));

    assert.strictEqual(dialog.isOpen, false);
  });

  it("ignores a script's click on Trust", function () {
    scriptClick.run(button("Trust"));

    assert.deepStrictEqual(listener.choices, []);
  });

  it("reports Off on this site", function () {
    userClick.run(button("Off on this site"));

    assert.deepStrictEqual(listener.choices, ["off"]);
  });

  it("ignores a script's click on Off on this site", function () {
    scriptClick.run(button("Off on this site"));

    assert.deepStrictEqual(listener.choices, []);
  });

  it("reports nothing on Cancel", function () {
    userClick.run(button("Cancel"));

    assert.deepStrictEqual(listener.choices, []);
  });

  it("leaves nothing in the page on Cancel", function () {
    userClick.run(button("Cancel"));

    assert.strictEqual(document.body.children.length, 0);
  });

  it("closes on Escape", function () {
    const element = document.querySelector("[role='dialog']");
    const view = document.defaultView;
    if (element === null || view === null) {
      assert.fail("the dialog should be in the page");
    }
    const event = new view.Event("keydown", { cancelable: true });
    Object.defineProperty(event, "key", { value: "Escape" });

    element.dispatchEvent(event);

    assert.strictEqual(dialog.isOpen, false);
  });
});
