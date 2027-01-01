import assert from "node:assert";
import { describe, it } from "node:test";
import PageAskButton from "../../src/ui/PageAskButton";
import PageProfiles from "../../src/ui/PageProfiles";
import CreateDiffPage from "../forgejo/CreateDiffPage";
import AskTargetListener from "./AskTargetListener";
import DispatchClick from "./DispatchClick";
import ThreadPresence from "./ThreadPresence";

describe("PageAskButton", function () {
  const toolbar = '<div class="diff-detail-box"><div class="diff-detail-actions"><button class="ui tiny button">Review</button></div></div>';

  function setup(profile = PageProfiles.PR): { document: Document; button: PageAskButton; presence: ThreadPresence; listener: AskTargetListener; root: Element } {
    const document = new CreateDiffPage().run();
    const presence = new ThreadPresence();
    const listener = new AskTargetListener();
    const button = new PageAskButton(document, presence, profile);
    button.listen(listener);
    const root = document.querySelector("#diff-file-boxes");
    if (root === null) {
      assert.fail("fixture has no diff root");
    }
    return { document, button, presence, listener, root };
  }

  function prButton(document: Document): Element {
    const element = document.querySelector(".forgejo-ask-pr-button");
    if (element === null) {
      assert.fail("the PR button should be on the page");
    }
    return element;
  }

  it("puts the button first in the toolbar actions", function () {
    const { document, button, root } = setup();
    root.insertAdjacentHTML("beforebegin", toolbar);

    button.install(root);

    assert.ok(document.querySelector(".diff-detail-actions > .forgejo-ask-pr-button:first-child") !== null);
  });

  it("puts the button above the file list when there is no toolbar", function () {
    const { document, button, root } = setup();

    button.install(root);

    const element = prButton(document);

    assert.strictEqual(element.nextElementSibling === root, true);
  });

  it("says what it asks about on a PR page", function () {
    const { document, button, root } = setup();

    button.install(root);

    const element = prButton(document);

    assert.strictEqual(element.textContent, "Ask about PR");
  });

  it("says what it asks about on a commit page", function () {
    const { document, button, root } = setup(PageProfiles.COMMIT);

    button.install(root);

    const element = prButton(document);

    assert.strictEqual(element.textContent, "Ask about commit");
  });

  it("does not add the button twice", function () {
    const { document, button, root } = setup();

    button.install(root);
    button.install(root);

    assert.strictEqual(document.querySelectorAll(".forgejo-ask-pr-button").length, 1);
  });

  it("asks about the whole PR without an anchor", function () {
    const { document, button, listener, root } = setup();
    button.install(root);
    const element = prButton(document);

    new DispatchClick().run(element);

    const ask = listener.asks[0];
    if (ask === undefined) {
      assert.fail("the click should ask");
    }
    assert.deepStrictEqual([ask.target, ask.anchor === undefined], [{}, true]);
  });

  it("marks the button when the PR has a thread", function () {
    const { document, button, presence, root } = setup();
    presence.targets.push({});

    button.install(root);

    const element = prButton(document);

    assert.strictEqual(element.classList.contains("forgejo-ask-has-thread"), true);
  });

  it("does not mark the button for a line thread", function () {
    const { document, button, presence, root } = setup();
    presence.targets.push({ filePath: "src/Greeter.ts", line: { side: "right", number: 1 } });

    button.install(root);

    const element = prButton(document);

    assert.strictEqual(element.classList.contains("forgejo-ask-has-thread"), false);
  });

  it("removes the mark after refresh when the thread is gone", function () {
    const { document, button, presence, root } = setup();
    presence.targets.push({});
    button.install(root);

    presence.targets.pop();
    button.refresh();

    const element = prButton(document);

    assert.strictEqual(element.classList.contains("forgejo-ask-has-thread"), false);
  });
});
