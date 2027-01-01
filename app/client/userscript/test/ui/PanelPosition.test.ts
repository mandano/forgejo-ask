import assert from "node:assert";
import { describe, it } from "node:test";
import PanelPosition from "../../src/ui/PanelPosition";

describe("PanelPosition", function () {
  const position = new PanelPosition();
  const anchor = { top: 100, bottom: 120, left: 300, width: 600 };

  it("opens below the anchor in page coordinates", function () {
    const placement = position.compute(anchor, { top: 0, bottom: 0, left: 200, width: 1000 }, 0, 500, 1400);

    assert.strictEqual(placement.top, 624);
  });

  it("puts the panel's bottom edge just above the anchor in page coordinates", function () {
    const placement = position.computeAbove(anchor, { top: 0, bottom: 0, left: 200, width: 1000 }, 0, 500, 1400);

    assert.strictEqual(placement.top, 596);
  });

  it("keeps the horizontal placement above the anchor", function () {
    const container = { top: 0, bottom: 0, left: 200, width: 1200 };

    const above = position.computeAbove(anchor, container, 0, 0, 1400);

    const below = position.compute(anchor, container, 0, 0, 1400);
    assert.deepStrictEqual([above.left, above.width], [below.left, below.width]);
  });

  it("fits a panel above the anchor into the space up to the viewport's top", function () {
    const maxHeight = position.maxHeightAbove({ top: 400, bottom: 420, left: 0, width: 600 }, 900);

    assert.strictEqual(maxHeight, 380);
  });

  it("caps a panel above a low anchor like the CSS, at 70% of the viewport", function () {
    const maxHeight = position.maxHeightAbove({ top: 850, bottom: 870, left: 0, width: 600 }, 900);

    assert.strictEqual(maxHeight, 630);
  });

  it("keeps a minimum height above an anchor near the viewport's top", function () {
    const maxHeight = position.maxHeightAbove({ top: 30, bottom: 50, left: 0, width: 600 }, 900);

    assert.strictEqual(maxHeight, PanelPosition.MIN_HEIGHT_ABOVE);
  });

  it("caps the width", function () {
    const placement = position.compute(anchor, { top: 0, bottom: 0, left: 200, width: 1200 }, 0, 0, 1400);

    assert.strictEqual(placement.width, 760);
  });

  it("indents from the container's left edge", function () {
    const placement = position.compute(anchor, { top: 0, bottom: 0, left: 200, width: 1200 }, 0, 0, 1400);

    assert.strictEqual(placement.left, 216);
  });

  it("counts a row with a box as shown", function () {
    assert.strictEqual(position.isShown(anchor), true);
  });

  it("counts a row of a collapsed file, with an empty box, as not shown", function () {
    assert.strictEqual(position.isShown({ top: 0, bottom: 0, left: 0, width: 0 }), false);
  });

  it("stays inside a narrow viewport", function () {
    const placement = position.compute(anchor, { top: 0, bottom: 0, left: 300, width: 600 }, 0, 0, 700);

    assert.ok(placement.left + placement.width <= 700 - 16);
  });

  it("sees two boxes that share an area as overlapping", function () {
    assert.strictEqual(position.overlaps(anchor, { top: 110, bottom: 300, left: 0, width: 900 }), true);
  });

  it("doesn't count boxes that only touch as overlapping", function () {
    assert.strictEqual(position.overlaps(anchor, { top: 120, bottom: 300, left: 0, width: 900 }), false);
  });

  it("doesn't count boxes side by side as overlapping", function () {
    assert.strictEqual(position.overlaps(anchor, { top: 100, bottom: 120, left: 900, width: 300 }), false);
  });

  it("lets a removed element's empty box overlap nothing", function () {
    assert.strictEqual(position.overlaps({ top: -50, bottom: 50, left: -10, width: 600 }, { top: 0, bottom: 0, left: 0, width: 0 }), false);
  });

  it("counts comments beyond 60% of the viewport as tall", function () {
    assert.strictEqual(position.isTall({ top: 0, bottom: 601, left: 0, width: 900 }, 1000), true);
  });

  it("doesn't count comments of 60% of the viewport as tall", function () {
    assert.strictEqual(position.isTall({ top: 0, bottom: 600, left: 0, width: 900 }, 1000), false);
  });
});
