import assert from "node:assert";
import { describe, it } from "node:test";
import PanelHeight from "../../src/ui/PanelHeight";
import PanelPosition from "../../src/ui/PanelPosition";
import CreateDiffPage from "../forgejo/CreateDiffPage";

describe("PanelHeight", function () {
  const nearTop = { top: 300, bottom: 320, left: 0, width: 600 };
  const furtherDown = { top: 600, bottom: 620, left: 0, width: 600 };

  function setup(): { root: HTMLElement; height: PanelHeight } {
    const document = new CreateDiffPage().run();
    const root = document.createElement("div");
    const height = new PanelHeight(root, new PanelPosition());
    return { root, height };
  }

  it("limits the panel to the space above the row", function () {
    const { root, height } = setup();

    height.grow(nearTop, 1000);

    assert.strictEqual(root.style.maxHeight, "280px");
  });

  it("grows with the space", function () {
    const { root, height } = setup();
    height.grow(nearTop, 1000);

    height.grow(furtherDown, 1000);

    assert.strictEqual(root.style.maxHeight, "580px");
  });

  it("never shrinks with the space", function () {
    const { root, height } = setup();
    height.grow(furtherDown, 1000);

    height.grow(nearTop, 1000);

    assert.strictEqual(root.style.maxHeight, "580px");
  });

  it("removes the limit on release", function () {
    const { root, height } = setup();
    height.grow(nearTop, 1000);

    height.release();

    assert.strictEqual(root.style.maxHeight, "");
  });

  it("remembers the gained height after a release", function () {
    const { root, height } = setup();
    height.grow(furtherDown, 1000);
    height.release();

    height.grow(nearTop, 1000);

    assert.strictEqual(root.style.maxHeight, "580px");
  });

  it("forgets the gained height on a reset", function () {
    const { root, height } = setup();
    height.grow(furtherDown, 1000);
    height.reset();

    height.grow(nearTop, 1000);

    assert.strictEqual(root.style.maxHeight, "280px");
  });
});
