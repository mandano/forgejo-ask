import assert from "node:assert";
import { describe, it } from "node:test";
import AskTargetMatcher from "../../src/request/AskTargetMatcher";
import DiffRowReader from "../../src/forgejo/DiffRowReader";
import AskButtons from "../../src/ui/AskButtons";
import ButtonLayouts from "../../src/ui/ButtonLayouts";
import DiffObserver from "../../src/ui/DiffObserver";
import DiffPageStart from "../../src/ui/DiffPageStart";
import PageAskButton from "../../src/ui/PageAskButton";
import PageProfiles from "../../src/ui/PageProfiles";
import CreateCommitPage from "../forgejo/CreateCommitPage";
import CreateButtonPreferences from "../settings/CreateButtonPreferences";
import Observer from "./Observer";
import PageWatcher from "./PageWatcher";
import ThreadIndicators from "./ThreadIndicators";
import ThreadPresence from "./ThreadPresence";

describe("DiffPageStart", function () {
  function setup(showPageButton = true): { document: Document; indicators: ThreadIndicators; start: DiffPageStart; root: Element; watcher: PageWatcher } {
    const document = new CreateCommitPage().run();
    const presence = new ThreadPresence();
    const buttons = new AskButtons(document, new DiffRowReader(), ButtonLayouts.DIFF, new AskTargetMatcher(), presence);
    const observer = new DiffObserver(Observer, buttons);
    const indicators = new ThreadIndicators();
    const preferences = new CreateButtonPreferences().run({ page: showPageButton });
    const watcher = new PageWatcher();
    const start = new DiffPageStart(observer, new PageAskButton(document, presence, PageProfiles.COMMIT), indicators, preferences, [watcher]);
    const root = document.querySelector("#diff-file-boxes");
    if (root === null) {
      assert.fail("fixture has no diff root");
    }
    return { document, indicators, start, root, watcher };
  }

  it("adds the line buttons", function () {
    const { document, start, root } = setup();

    start.start(root);

    assert.strictEqual(document.querySelectorAll(".forgejo-ask-button").length, 4);
  });

  it("adds the page button to the bar above the files when it is ticked", function () {
    const { document, start, root } = setup();

    start.start(root);

    assert.ok(document.querySelector(".diff-detail-actions > .forgejo-ask-pr-button") !== null);
  });

  it("adds no page button when it isn't ticked", function () {
    const { document, start, root } = setup(false);

    start.start(root);

    assert.strictEqual(document.querySelectorAll(".forgejo-ask-pr-button").length, 0);
  });

  it("still adds the line buttons when the page button isn't ticked", function () {
    const { document, start, root } = setup(false);

    start.start(root);

    assert.strictEqual(document.querySelectorAll(".forgejo-ask-button").length, 4);
  });

  it("starts the watchers that keep the panel off comment forms", function () {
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
