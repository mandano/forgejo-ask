import assert from "node:assert";
import { beforeEach, describe, it } from "node:test";
import ForgejoSelectors from "../../src/forgejo/ForgejoSelectors";
import ButtonLocker from "../../src/ui/ButtonLocker";
import DiffObserver from "../../src/ui/DiffObserver";
import LockedBadge from "../../src/ui/LockedBadge";
import LockedPage from "../../src/ui/LockedPage";
import NoThreadPresence from "../../src/ui/NoThreadPresence";
import PageAskButton from "../../src/ui/PageAskButton";
import PageProfiles from "../../src/ui/PageProfiles";
import CreateDiffPage from "../forgejo/CreateDiffPage";
import Observer from "./Observer";

describe("LockedPage", function () {
  let document: Document;
  let page: LockedPage;

  beforeEach(function () {
    document = new CreateDiffPage().run();
    const pageButton = new PageAskButton(document, new NoThreadPresence(), PageProfiles.PR);
    const observer = new DiffObserver(Observer, { decorate: function (): void {} });
    page = new LockedPage(observer, pageButton, new ButtonLocker(document, "why"), new LockedBadge(document, "why"));
    const root = document.querySelector(ForgejoSelectors.DIFF_ROOT);
    if (root === null) {
      throw new Error("the fixture should have a diff root");
    }

    page.show(root);
  });

  it("locks the page button", function () {
    assert.strictEqual(document.querySelectorAll(`.${PageAskButton.BUTTON_CLASS}.${ButtonLocker.LOCKED_CLASS}`).length, 1);
  });

  it("shows the badge", function () {
    assert.strictEqual(document.querySelectorAll(`.${LockedBadge.LOCKED_CLASS}`).length, 1);
  });

  it("removes the buttons", function () {
    page.remove();

    assert.strictEqual(document.querySelectorAll(`.${ButtonLocker.LOCKED_CLASS}`).length, 0);
  });

  it("removes the badge", function () {
    page.remove();

    assert.strictEqual(document.querySelectorAll(`.${LockedBadge.LOCKED_CLASS}`).length, 0);
  });
});
