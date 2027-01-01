import assert from "node:assert";
import { describe, it } from "node:test";
import AskTargetMatcher from "../../src/request/AskTargetMatcher";
import FileViewRowReader from "../../src/forgejo/FileViewRowReader";
import AskButtons from "../../src/ui/AskButtons";
import ButtonLayouts from "../../src/ui/ButtonLayouts";
import CreateFileViewPage from "../forgejo/CreateFileViewPage";
import AskTargetListener from "./AskTargetListener";
import DispatchClick from "./DispatchClick";
import ThreadPresence from "./ThreadPresence";

describe("AskButtons on a file view", function () {
  function setup(content = CreateFileViewPage.CODE): { document: Document; listener: AskTargetListener; buttons: AskButtons; root: Element } {
    const document = new CreateFileViewPage().run(CreateFileViewPage.BRANCH_ACTIONS, content);
    const listener = new AskTargetListener();
    const buttons = new AskButtons(document, new FileViewRowReader("src/lib/math.ts"), ButtonLayouts.FILE_VIEW, new AskTargetMatcher(), new ThreadPresence());
    buttons.listen(listener);
    const root = document.querySelector(".non-diff-file-content");
    if (root === null) {
      assert.fail("fixture has no file box");
    }
    buttons.decorate(root);
    return { document, listener, buttons, root };
  }

  it("adds a button to every line", function () {
    const { document } = setup();

    assert.strictEqual(document.querySelectorAll("td.lines-code > .forgejo-ask-button").length, 3);
  });

  it("adds no button to the line number cells", function () {
    const { document } = setup();

    assert.strictEqual(document.querySelectorAll("td.lines-num .forgejo-ask-button").length, 0);
  });

  it("adds the file button to the file header's actions", function () {
    const { document } = setup();

    assert.strictEqual(document.querySelectorAll(".file-actions > .forgejo-ask-file-button").length, 1);
  });

  it("names the file button for a file view", function () {
    const { document } = setup();

    const button = document.querySelector(".forgejo-ask-file-button");
    if (button === null) {
      assert.fail("the file should have a button");
    }
    assert.strictEqual(button.textContent, "Ask about this file");
  });

  it("adds nothing twice", function () {
    const { document, buttons, root } = setup();

    buttons.decorate(root);

    assert.strictEqual(document.querySelectorAll(".forgejo-ask-button, .forgejo-ask-file-button").length, 4);
  });

  it("reports a line on click", function () {
    const { document, listener } = setup();
    const button = document.querySelector('td[rel="L2"] .forgejo-ask-button');
    if (button === null) {
      assert.fail("line 2 should have a button");
    }

    new DispatchClick().run(button);

    const ask = listener.asks[0];
    if (ask === undefined) {
      assert.fail("the click should ask");
    }
    assert.deepStrictEqual(ask.target, { filePath: "src/lib/math.ts", line: { side: "right", number: 2 } });
  });

  it("adds only the file button to rendered Markdown", function () {
    const { document } = setup(CreateFileViewPage.MARKDOWN);

    assert.deepStrictEqual(
      [document.querySelectorAll(".forgejo-ask-button").length, document.querySelectorAll(".forgejo-ask-file-button").length],
      [0, 1],
    );
  });

  it("adds no button to an image", function () {
    const { document } = setup(CreateFileViewPage.IMAGE);

    assert.strictEqual(document.querySelectorAll(".forgejo-ask-button, .forgejo-ask-file-button").length, 0);
  });
});
