import assert from "node:assert";
import { afterEach, beforeEach, describe, it } from "node:test";
import CommentRowFinder from "../../src/forgejo/CommentRowFinder";
import OcticonBuilder from "../../src/ui/OcticonBuilder";
import PanelBuilder from "../../src/ui/PanelBuilder";
import type PanelElementsDto from "../../src/ui/PanelElementsDto";
import PanelHeight from "../../src/ui/PanelHeight";
import PanelPlacer from "../../src/ui/PanelPlacer";
import PanelPosition from "../../src/ui/PanelPosition";
import CreateDiffPage from "../forgejo/CreateDiffPage";
import CreateShownRow from "./CreateShownRow";
import DispatchClick from "./DispatchClick";
import InsertCommentRow from "./InsertCommentRow";
import StubBoundingBox from "./StubBoundingBox";
import StubViewport from "./StubViewport";

describe("PanelPlacer", function () {
  const viewport = new StubViewport();

  beforeEach(() => viewport.run());

  afterEach(() => viewport.restore());

  function setup(): { document: Document; elements: PanelElementsDto; placer: PanelPlacer } {
    const document = new CreateDiffPage().run();
    const elements = new PanelBuilder(document, new OcticonBuilder(document)).build();
    const placer = new PanelPlacer(elements.root, elements.flip, new PanelPosition(), new CommentRowFinder(), new PanelHeight(elements.root, new PanelPosition()));
    return { document, elements, placer };
  }

  it("floats without an anchor", function () {
    const { elements, placer } = setup();

    placer.place(undefined);

    assert.strictEqual(elements.root.classList.contains("forgejo-ask-floating"), true);
  });

  it("hides the flip button while floating", function () {
    const { elements, placer } = setup();

    placer.place(undefined);

    assert.strictEqual(elements.flip.hidden, true);
  });

  it("opens below a shown row", function () {
    const { document, elements, placer } = setup();
    const row = new CreateShownRow().run(document);

    placer.place(row);

    assert.deepStrictEqual([elements.root.classList.contains("forgejo-ask-floating"), elements.root.classList.contains("forgejo-ask-above"), elements.root.style.top !== ""], [false, false, true]);
  });

  it("shows the flip button next to a shown row", function () {
    const { document, elements, placer } = setup();
    const row = new CreateShownRow().run(document);

    placer.place(row);

    assert.deepStrictEqual([elements.flip.hidden, elements.flip.getAttribute("aria-label")], [false, "Move above the line"]);
  });

  it("moves above the row on a click on the flip button", function () {
    const { document, elements, placer } = setup();
    const row = new CreateShownRow().run(document);
    placer.place(row);

    new DispatchClick().run(elements.flip);

    assert.strictEqual(elements.root.classList.contains("forgejo-ask-above"), true);
  });

  it("limits the panel's height above the row", function () {
    const { document, elements, placer } = setup();
    const row = new CreateShownRow().run(document);
    placer.place(row);

    new DispatchClick().run(elements.flip);

    assert.notStrictEqual(elements.root.style.maxHeight, "");
  });

  it("drops the height limit back below the row", function () {
    const { document, elements, placer } = setup();
    const row = new CreateShownRow().run(document);
    placer.place(row);
    new DispatchClick().run(elements.flip);

    new DispatchClick().run(elements.flip);

    assert.strictEqual(elements.root.style.maxHeight, "");
  });

  it("offers to move back below once above", function () {
    const { document, elements, placer } = setup();
    const row = new CreateShownRow().run(document);
    placer.place(row);

    new DispatchClick().run(elements.flip);

    assert.strictEqual(elements.flip.getAttribute("aria-label"), "Move below the line");
  });

  it("moves back below on a second click", function () {
    const { document, elements, placer } = setup();
    const row = new CreateShownRow().run(document);
    placer.place(row);
    new DispatchClick().run(elements.flip);

    new DispatchClick().run(elements.flip);

    assert.strictEqual(elements.root.classList.contains("forgejo-ask-above"), false);
  });

  it("opens the next thread below again", function () {
    const { document, elements, placer } = setup();
    const row = new CreateShownRow().run(document);
    placer.place(row);
    new DispatchClick().run(elements.flip);

    placer.place(row);

    assert.strictEqual(elements.root.classList.contains("forgejo-ask-above"), false);
  });

  it("floats when the row's file is collapsed", function () {
    const { document, elements, placer } = setup();
    const cell = document.querySelector("tr[data-line-type=add] td.lines-code");
    if (cell === null) {
      assert.fail("the fixture should have an added line");
    }

    placer.place(cell);

    assert.deepStrictEqual([elements.root.classList.contains("forgejo-ask-floating"), elements.root.style.width], [true, ""]);
  });

  it("drops the line placement when it floats next", function () {
    const { document, elements, placer } = setup();
    const row = new CreateShownRow().run(document);
    placer.place(row);
    new DispatchClick().run(elements.flip);

    placer.place(undefined);

    assert.deepStrictEqual(
      [elements.root.style.top, elements.root.style.left, elements.root.style.width, elements.root.style.maxHeight, elements.root.classList.contains("forgejo-ask-above")],
      ["", "", "", "", false],
    );
  });

  it("opens below the comment row of its line", function () {
    const { document, elements, placer } = setup();
    const row = new CreateShownRow().run(document);
    new InsertCommentRow().run(row, 120, 200);

    placer.place(row);

    assert.strictEqual(elements.root.style.top, "324px");
  });

  it("opens above its line when the comment row is tall", function () {
    const { document, elements, placer } = setup();
    const row = new CreateShownRow().run(document);
    new InsertCommentRow().run(row, 120, 700);

    placer.place(row);

    assert.strictEqual(elements.root.classList.contains("forgejo-ask-above"), true);
  });

  it("follows its line on a refresh", function () {
    const { document, elements, placer } = setup();
    const row = new CreateShownRow().run(document);
    placer.place(row);
    new InsertCommentRow().run(row, 120, 50);

    placer.refresh();

    assert.strictEqual(elements.root.style.top, "174px");
  });

  it("keeps floating on a refresh", function () {
    const { elements, placer } = setup();
    placer.place(undefined);

    placer.refresh();

    assert.strictEqual(elements.root.classList.contains("forgejo-ask-floating"), true);
  });

  it("goes below its line for a form further up", function () {
    const { document, elements, placer } = setup();
    const row = new CreateShownRow().run(document);
    const previous = row.previousElementSibling;
    if (previous === null) {
      assert.fail("the fixture should have a line above");
    }
    placer.place(row);
    new DispatchClick().run(elements.flip);
    const commentRow = new InsertCommentRow().run(previous, 40, 60);

    placer.yieldTo(commentRow);

    assert.strictEqual(elements.root.classList.contains("forgejo-ask-above"), false);
  });

  it("stays away from a form it would cover again once settled", function () {
    const { document, elements, placer } = setup();
    const row = new CreateShownRow().run(document);
    const commentRow = new InsertCommentRow().run(row, 160, 200);
    // A line between the panel's line and the form: the form isn't on the panel's own line.
    row.after(document.createElement("tr"));
    placer.place(row);
    placer.yieldTo(commentRow);
    new StubBoundingBox().run(elements.root, 124, 16, 760, 300);

    placer.settle();

    assert.strictEqual(elements.root.classList.contains("forgejo-ask-above"), true);
  });

  it("keeps the side the user flipped to when it settles", function () {
    const { document, elements, placer } = setup();
    const row = new CreateShownRow().run(document);
    placer.place(row);
    new DispatchClick().run(elements.flip);

    placer.settle();

    assert.strictEqual(elements.root.classList.contains("forgejo-ask-above"), true);
  });

  it("grows above its line when there is more space", function () {
    const { document, elements, placer } = setup();
    const row = new CreateShownRow().run(document);
    elements.root.hidden = false;
    placer.place(row);
    new DispatchClick().run(elements.flip);
    new StubBoundingBox().run(row, 500, 0, 900, 20);

    placer.grow();

    assert.strictEqual(elements.root.style.maxHeight, "480px");
  });

  it("sets no height limit below its line", function () {
    const { document, elements, placer } = setup();
    const row = new CreateShownRow().run(document);
    elements.root.hidden = false;
    placer.place(row);

    placer.grow();

    assert.strictEqual(elements.root.style.maxHeight, "");
  });

  it("keeps the gained height when it moves below its line and back", function () {
    const { document, elements, placer } = setup();
    const row = new CreateShownRow().run(document);
    const box = new StubBoundingBox();
    const click = new DispatchClick();
    box.run(row, 500, 0, 900, 20);
    placer.place(row);
    click.run(elements.flip);
    box.run(row, 100, 0, 900, 20);

    click.run(elements.flip);
    click.run(elements.flip);

    assert.strictEqual(elements.root.style.maxHeight, "480px");
  });

  it("starts over with the height for the next opened thread", function () {
    const { document, elements, placer } = setup();
    const row = new CreateShownRow().run(document);
    const box = new StubBoundingBox();
    const click = new DispatchClick();
    box.run(row, 500, 0, 900, 20);
    placer.place(row);
    click.run(elements.flip);
    box.run(row, 100, 0, 900, 20);

    placer.place(row);
    click.run(elements.flip);

    assert.strictEqual(elements.root.style.maxHeight, "200px");
  });
});
