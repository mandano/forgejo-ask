import assert from "node:assert";
import { afterEach, beforeEach, describe, it } from "node:test";
import CommentRowFinder from "../../src/forgejo/CommentRowFinder";
import DiffResizeWatcher from "../../src/ui/DiffResizeWatcher";
import OcticonBuilder from "../../src/ui/OcticonBuilder";
import PanelBuilder from "../../src/ui/PanelBuilder";
import type PanelElementsDto from "../../src/ui/PanelElementsDto";
import PanelHeight from "../../src/ui/PanelHeight";
import PanelPlacer from "../../src/ui/PanelPlacer";
import PanelPosition from "../../src/ui/PanelPosition";
import CreateDiffPage from "../forgejo/CreateDiffPage";
import CreateShownRow from "./CreateShownRow";
import InsertCommentRow from "./InsertCommentRow";
import ResizeObserver from "./ResizeObserver";
import StubViewport from "./StubViewport";

describe("DiffResizeWatcher", function () {
  const viewport = new StubViewport();

  beforeEach(() => viewport.run());

  afterEach(() => viewport.restore());

  function setup(): { elements: PanelElementsDto; root: Element; row: Element; watcher: DiffResizeWatcher } {
    const document = new CreateDiffPage().run();
    const elements = new PanelBuilder(document, new OcticonBuilder(document)).build();
    const placer = new PanelPlacer(elements.root, elements.flip, new PanelPosition(), new CommentRowFinder(), new PanelHeight(elements.root, new PanelPosition()));
    const row = new CreateShownRow().run(document);
    placer.place(row);
    const root = document.querySelector("#diff-file-boxes");
    if (root === null) {
      assert.fail("fixture should have a diff root");
    }
    const watcher = new DiffResizeWatcher(ResizeObserver, placer);
    watcher.start(root);
    return { elements, root, row, watcher };
  }

  it("moves the panel when the diff changes its size", function () {
    const { elements, root, row } = setup();
    new InsertCommentRow().run(row, 120, 200);

    ResizeObserver.report(root);

    assert.strictEqual(elements.root.style.top, "324px");
  });

  it("leaves the panel alone once stopped", function () {
    const { elements, root, row, watcher } = setup();
    new InsertCommentRow().run(row, 120, 200);

    watcher.stop();
    ResizeObserver.report(root);

    assert.strictEqual(elements.root.style.top, "124px");
  });
});
