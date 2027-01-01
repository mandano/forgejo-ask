import assert from "node:assert";
import { describe, it } from "node:test";
import AskTargetMatcher from "../../src/request/AskTargetMatcher";
import DiffRowReader from "../../src/forgejo/DiffRowReader";
import AskButtons from "../../src/ui/AskButtons";
import ButtonLayouts from "../../src/ui/ButtonLayouts";
import CreateCommitPage from "../forgejo/CreateCommitPage";
import AskTargetListener from "./AskTargetListener";
import DispatchClick from "./DispatchClick";
import ThreadPresence from "./ThreadPresence";

describe("AskButtons on a commit page", function () {
  function setup(): { document: Document; listener: AskTargetListener } {
    const document = new CreateCommitPage().run();
    const listener = new AskTargetListener();
    const buttons = new AskButtons(document, new DiffRowReader(), ButtonLayouts.DIFF, new AskTargetMatcher(), new ThreadPresence());
    buttons.listen(listener);
    const root = document.querySelector("#diff-file-boxes");
    if (root === null) {
      assert.fail("fixture has no diff root");
    }
    buttons.decorate(root);
    return { document, listener };
  }

  it("adds a button to both sides of every line, but not the hunk header", function () {
    const { document } = setup();

    assert.strictEqual(document.querySelectorAll(".forgejo-ask-button").length, 4);
  });

  it("adds the file button to the file header", function () {
    const { document } = setup();

    assert.strictEqual(document.querySelectorAll(".diff-file-header-actions .forgejo-ask-file-button").length, 1);
  });

  it("reports a new-side line on click", function () {
    const { document, listener } = setup();
    const button = document.querySelector("tr[data-line-type=del] td.lines-code-new .forgejo-ask-button");
    if (button === null) {
      assert.fail("the changed line should have a button");
    }

    new DispatchClick().run(button);

    const ask = listener.asks[0];
    if (ask === undefined) {
      assert.fail("the click should ask");
    }
    assert.deepStrictEqual(ask.target, { filePath: "docs/notes.txt", line: { side: "right", number: 2 } });
  });
});
