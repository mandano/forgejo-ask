import assert from "node:assert";
import { describe, it } from "node:test";
import AskTargetMatcher from "../../src/request/AskTargetMatcher";
import FileViewRowReader from "../../src/forgejo/FileViewRowReader";
import AskButtons from "../../src/ui/AskButtons";
import ButtonLayouts from "../../src/ui/ButtonLayouts";
import FilePageStart from "../../src/ui/FilePageStart";
import CreateFileViewPage from "../forgejo/CreateFileViewPage";
import PageWatcher from "./PageWatcher";
import ThreadIndicators from "./ThreadIndicators";
import ThreadPresence from "./ThreadPresence";

describe("FilePageStart", function () {
  function setup(): { document: Document; indicators: ThreadIndicators; start: FilePageStart; root: Element; watcher: PageWatcher } {
    const document = new CreateFileViewPage().run();
    const buttons = new AskButtons(document, new FileViewRowReader("src/lib/math.ts"), ButtonLayouts.FILE_VIEW, new AskTargetMatcher(), new ThreadPresence());
    const indicators = new ThreadIndicators();
    const watcher = new PageWatcher();
    const start = new FilePageStart(buttons, indicators, watcher);
    const root = document.querySelector(".non-diff-file-content");
    if (root === null) {
      assert.fail("fixture has no file box");
    }
    return { document, indicators, start, root, watcher };
  }

  it("adds the line buttons and the file button", function () {
    const { document, start, root } = setup();

    start.start(root);

    assert.strictEqual(document.querySelectorAll(".forgejo-ask-button, .forgejo-ask-file-button").length, 4);
  });

  it("adds no page button", function () {
    const { document, start, root } = setup();

    start.start(root);

    assert.strictEqual(document.querySelectorAll(".forgejo-ask-pr-button").length, 0);
  });

  it("starts the panel's watcher", function () {
    const { start, root, watcher } = setup();

    start.start(root);

    assert.strictEqual(watcher.roots.length, 1);
  });

  it("shows the stored threads", function () {
    const { indicators, start, root } = setup();

    start.start(root);

    assert.strictEqual(indicators.refreshes, 1);
  });
});
