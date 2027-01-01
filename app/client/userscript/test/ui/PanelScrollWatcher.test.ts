import assert from "node:assert";
import { afterEach, beforeEach, describe, it } from "node:test";
import CommentRowFinder from "../../src/forgejo/CommentRowFinder";
import OcticonBuilder from "../../src/ui/OcticonBuilder";
import PanelBuilder from "../../src/ui/PanelBuilder";
import PanelHeight from "../../src/ui/PanelHeight";
import PanelPlacer from "../../src/ui/PanelPlacer";
import PanelPosition from "../../src/ui/PanelPosition";
import PanelScrollWatcher from "../../src/ui/PanelScrollWatcher";
import CreateDiffPage from "../forgejo/CreateDiffPage";
import CreateShownRow from "./CreateShownRow";
import DispatchClick from "./DispatchClick";
import StubBoundingBox from "./StubBoundingBox";
import StubViewport from "./StubViewport";

describe("PanelScrollWatcher", function () {
  const viewport = new StubViewport();

  beforeEach(() => viewport.run());

  afterEach(() => viewport.restore());

  it("grows the panel above its line on a scroll", function () {
    const document = new CreateDiffPage().run();
    const elements = new PanelBuilder(document, new OcticonBuilder(document)).build();
    const position = new PanelPosition();
    const height = new PanelHeight(elements.root, position);
    const placer = new PanelPlacer(elements.root, elements.flip, position, new CommentRowFinder(), height);
    const row = new CreateShownRow().run(document);
    const target = new EventTarget();
    new PanelScrollWatcher(target, placer).start();
    elements.root.hidden = false;
    placer.place(row);
    new DispatchClick().run(elements.flip);
    new StubBoundingBox().run(row, 500, 0, 900, 20);

    target.dispatchEvent(new Event("scroll"));

    assert.strictEqual(elements.root.style.maxHeight, "480px");
  });
});
