import assert from "node:assert";
import { describe, it } from "node:test";
import AskTargetMatcher from "../../src/request/AskTargetMatcher";
import DiffRowReader from "../../src/forgejo/DiffRowReader";
import AskButtons from "../../src/ui/AskButtons";
import ButtonLayouts from "../../src/ui/ButtonLayouts";
import CreateDiffPage from "../forgejo/CreateDiffPage";
import AskTargetListener from "./AskTargetListener";
import DispatchClick from "./DispatchClick";
import ThreadPresence from "./ThreadPresence";

describe("AskButtons", function () {
  function setup(layout = ButtonLayouts.DIFF): { document: Document; buttons: AskButtons; presence: ThreadPresence; listener: AskTargetListener; root: Element } {
    const document = new CreateDiffPage().run();
    const presence = new ThreadPresence();
    const listener = new AskTargetListener();
    const buttons = new AskButtons(document, new DiffRowReader(), layout, new AskTargetMatcher(), presence);
    buttons.listen(listener);
    const root = document.querySelector("#diff-file-boxes");
    if (root === null) {
      assert.fail("fixture has no diff root");
    }
    return { document, buttons, presence, listener, root };
  }

  it("adds a button to every line cell, but not the hunk header", function () {
    const { document, buttons, root } = setup();

    buttons.decorate(root);

    assert.strictEqual(document.querySelectorAll(".forgejo-ask-button").length, 6);
  });

  it("adds a file button to every file header", function () {
    const { document, buttons, root } = setup();

    buttons.decorate(root);

    assert.strictEqual(document.querySelectorAll(".diff-file-header-actions .forgejo-ask-file-button").length, 2);
  });

  it("adds no file button with a layout without them", function () {
    const { document, buttons, root } = setup(ButtonLayouts.DIFF_LINES_ONLY);

    buttons.decorate(root);

    assert.strictEqual(document.querySelectorAll(".forgejo-ask-file-button").length, 0);
  });

  it("still adds the line buttons with a layout without file buttons", function () {
    const { document, buttons, root } = setup(ButtonLayouts.DIFF_LINES_ONLY);

    buttons.decorate(root);

    assert.strictEqual(document.querySelectorAll(".forgejo-ask-button").length, 6);
  });

  it("does not add buttons twice", function () {
    const { document, buttons, root } = setup();

    buttons.decorate(root);
    buttons.decorate(root);

    assert.strictEqual(document.querySelectorAll(".forgejo-ask-button").length, 6);
  });

  it("decorates a row added later", function () {
    const { document, buttons, root } = setup();
    buttons.decorate(root);
    const tbody = document.querySelector("#diff-a tbody");
    const row = document.createElement("tr");
    row.setAttribute("data-line-type", "same");
    row.innerHTML = '<td class="lines-num lines-num-old" data-line-num="9"></td><td class="lines-num lines-num-new" data-line-num="10"></td><td class="lines-code"><code></code></td>';
    tbody?.append(row);

    buttons.decorate(row);

    assert.strictEqual(row.querySelectorAll(".forgejo-ask-button").length, 1);
  });

  it("reports the target on click", function () {
    const { document, buttons, listener, root } = setup();
    buttons.decorate(root);
    const button = document.querySelector("#diff-a tr[data-line-type=del] .forgejo-ask-button");
    if (button === null) {
      assert.fail("deleted line should have a button");
    }

    new DispatchClick().run(button);

    assert.deepStrictEqual(listener.asks.map((ask) => ask.target), [
      { filePath: "src/Greeter.ts", line: { side: "left", number: 2 } },
    ]);
  });

  it("marks a line that has a thread", function () {
    const { document, buttons, presence, root } = setup();
    presence.targets.push({ filePath: "src/Greeter.ts", line: { side: "right", number: 1 } });

    buttons.decorate(root);

    assert.strictEqual(document.querySelectorAll(".forgejo-ask-has-thread").length, 1);
  });

  it("updates the marks on refresh", function () {
    const { document, buttons, presence, root } = setup();
    buttons.decorate(root);
    presence.targets.push({ filePath: "src/config.json" });

    buttons.refresh();

    assert.ok(document.querySelector(".forgejo-ask-file-button.forgejo-ask-has-thread") !== null);
  });

  it("anchors a line target at its code cell, not its button", function () {
    const { buttons, root } = setup();
    buttons.decorate(root);

    const anchor = buttons.anchorFor({ filePath: "src/config.json", line: { side: "right", number: 7 } });

    if (anchor === undefined) {
      assert.fail("anchor should not be undefined");
    }
    assert.ok(anchor.matches("tr[data-line-type=add] td.lines-code"));
  });

  it("anchors a file target at its file header, not its button", function () {
    const { buttons, root } = setup();
    buttons.decorate(root);

    const anchor = buttons.anchorFor({ filePath: "src/config.json" });

    if (anchor === undefined) {
      assert.fail("anchor should not be undefined");
    }
    assert.ok(anchor.matches("h4.diff-file-header"));
  });

  it("has no anchor for a target whose row is not on the page", function () {
    const { buttons, root } = setup();
    buttons.decorate(root);

    const anchor = buttons.anchorFor({ filePath: "src/Other.ts", line: { side: "right", number: 1 } });

    assert.strictEqual(anchor, undefined);
  });

  it("doesn't mark the line buttons as at the end by default", function () {
    const { document, buttons, root } = setup();

    buttons.decorate(root);

    assert.strictEqual(document.querySelectorAll(`.${AskButtons.AT_END_CLASS}`).length, 0);
  });

  it("marks only the line buttons as at the end when the layout says so", function () {
    const { document, buttons, root } = setup({ ...ButtonLayouts.DIFF, lineButtonsAtEnd: true });

    buttons.decorate(root);

    const marked = document.querySelectorAll(`.${AskButtons.AT_END_CLASS}`).length;
    const lineButtons = document.querySelectorAll(`.${AskButtons.BUTTON_CLASS}.${AskButtons.AT_END_CLASS}`).length;
    assert.deepStrictEqual([marked, lineButtons], [6, 6]);
  });
});
