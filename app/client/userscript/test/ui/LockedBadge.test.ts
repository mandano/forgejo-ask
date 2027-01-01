import assert from "node:assert";
import { beforeEach, describe, it } from "node:test";
import { parseHTML } from "linkedom";
import LockedBadge from "../../src/ui/LockedBadge";
import DispatchClick from "./DispatchClick";

describe("LockedBadge", function () {
  let document: Document;
  let badge: LockedBadge;

  beforeEach(function () {
    document = parseHTML("<html><body></body></html>").document;
    badge = new LockedBadge(document, "why");
    badge.show();
  });

  function button(): Element {
    const found = document.querySelector(`.${LockedBadge.LOCKED_CLASS} button`);
    if (found === null) {
      throw new Error("the badge should be in the page");
    }

    return found;
  }

  it("reads Not trusted", function () {
    assert.strictEqual(button().textContent, LockedBadge.LABEL);
  });

  it("says why in its tooltip", function () {
    assert.strictEqual(button().getAttribute("title"), "why");
  });

  it("shows once", function () {
    badge.show();

    assert.strictEqual(document.querySelectorAll(`.${LockedBadge.LOCKED_CLASS}`).length, 1);
  });

  it("reports a click", function () {
    let clicks = 0;
    badge.listen({
      onLockedBadge: function () {
        clicks += 1;
      },
    });

    new DispatchClick().run(button());

    assert.strictEqual(clicks, 1);
  });

  it("leaves nothing in the page once removed", function () {
    badge.remove();

    assert.strictEqual(document.body.children.length, 0);
  });
});
