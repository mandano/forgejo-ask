import assert from "node:assert";
import { afterEach, beforeEach, describe, it } from "node:test";
import CommentRowFinder from "../../src/forgejo/CommentRowFinder";
import OcticonBuilder from "../../src/ui/OcticonBuilder";
import PanelBuilder from "../../src/ui/PanelBuilder";
import type PanelElementsDto from "../../src/ui/PanelElementsDto";
import PanelHeight from "../../src/ui/PanelHeight";
import PanelMinimizer from "../../src/ui/PanelMinimizer";
import PanelPlacer from "../../src/ui/PanelPlacer";
import PanelPosition from "../../src/ui/PanelPosition";
import PanelYielder from "../../src/ui/PanelYielder";
import CreateDiffPage from "../forgejo/CreateDiffPage";
import CreateShownRow from "./CreateShownRow";
import DispatchClick from "./DispatchClick";
import InsertCommentRow from "./InsertCommentRow";
import StubViewport from "./StubViewport";

describe("PanelYielder", function () {
  const viewport = new StubViewport();

  beforeEach(() => viewport.run());

  afterEach(() => viewport.restore());

  const click = new DispatchClick();

  function setup(): { elements: PanelElementsDto; minimizer: PanelMinimizer; placer: PanelPlacer; yielder: PanelYielder; row: Element } {
    const document = new CreateDiffPage().run();
    const elements = new PanelBuilder(document, new OcticonBuilder(document)).build();
    const placer = new PanelPlacer(elements.root, elements.flip, new PanelPosition(), new CommentRowFinder(), new PanelHeight(elements.root, new PanelPosition()));
    const minimizer = new PanelMinimizer(elements);
    const yielder = new PanelYielder(minimizer, placer);
    minimizer.listen(yielder);
    const row = new CreateShownRow().run(document);
    elements.root.hidden = false;
    placer.place(row);
    yielder.onCommentFormRequested();
    return { elements, minimizer, placer, yielder, row };
  }

  it("minimizes the panel for a form on its line", function () {
    const { minimizer, yielder, row } = setup();
    const commentRow = new InsertCommentRow().run(row, 120, 200);

    yielder.onCommentForm(commentRow);

    assert.strictEqual(minimizer.isMinimized, true);
  });

  it("moves the panel above its line for a form there", function () {
    const { elements, yielder, row } = setup();
    const commentRow = new InsertCommentRow().run(row, 120, 200);

    yielder.onCommentForm(commentRow);

    assert.strictEqual(elements.root.classList.contains(PanelPlacer.ABOVE_CLASS), true);
  });

  it("leaves a panel above its line in full", function () {
    const { elements, minimizer, yielder, row } = setup();
    click.run(elements.flip);
    const commentRow = new InsertCommentRow().run(row, 120, 200);

    yielder.onCommentForm(commentRow);

    assert.strictEqual(minimizer.isMinimized, false);
  });

  it("leaves a hidden panel alone", function () {
    const { elements, minimizer, yielder, row } = setup();
    elements.root.hidden = true;
    const commentRow = new InsertCommentRow().run(row, 120, 200);

    yielder.onCommentForm(commentRow);

    assert.strictEqual(minimizer.isMinimized, false);
  });

  it("puts a restored panel below the form", function () {
    const { elements, yielder, row } = setup();
    const commentRow = new InsertCommentRow().run(row, 120, 200);
    yielder.onCommentForm(commentRow);

    click.run(elements.minimize);

    assert.deepStrictEqual([elements.root.classList.contains(PanelPlacer.ABOVE_CLASS), elements.root.style.top], [false, "324px"]);
  });

  it("leaves a panel in full that was opened while the form was loading", function () {
    const { minimizer, placer, yielder, row } = setup();
    placer.place(row);
    const commentRow = new InsertCommentRow().run(row, 120, 200);

    yielder.onCommentForm(commentRow);

    assert.strictEqual(minimizer.isMinimized, false);
  });

  it("puts a panel opened while the form was loading below the form", function () {
    const { elements, placer, yielder, row } = setup();
    placer.place(row);
    const commentRow = new InsertCommentRow().run(row, 120, 200);

    yielder.onCommentForm(commentRow);

    assert.strictEqual(elements.root.style.top, "324px");
  });
});
