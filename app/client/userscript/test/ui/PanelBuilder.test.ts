import assert from "node:assert";
import { describe, it } from "node:test";
import { parseHTML } from "linkedom";
import OcticonBuilder from "../../src/ui/OcticonBuilder";
import PanelBuilder from "../../src/ui/PanelBuilder";

describe("PanelBuilder", function () {
  const { document } = parseHTML("<!DOCTYPE html><html><body></body></html>");
  const icons = new OcticonBuilder(document);

  it("builds a hidden dialog", function () {
    const elements = new PanelBuilder(document, icons).build();

    assert.deepStrictEqual([elements.root.getAttribute("role"), elements.root.hidden], ["dialog", true]);
  });

  it("says the thread is private", function () {
    const elements = new PanelBuilder(document, icons).build();

    assert.match(elements.root.textContent ?? "", /not posted to Forgejo/);
  });

  it("puts every part inside the root", function () {
    const elements = new PanelBuilder(document, icons).build();

    const inside = [elements.title, elements.log, elements.status, elements.input, elements.send, elements.close, elements.resolve];
    assert.ok(inside.every((element) => elements.root.contains(element)));
  });

  it("puts the model picker and label inside the root, hidden picker first", function () {
    const elements = new PanelBuilder(document, icons).build();

    const inside = [elements.modelSelect, elements.modelLabel].every((element) => elements.root.contains(element));
    assert.deepStrictEqual([inside, elements.modelSelect.hidden], [true, true]);
  });

  it("builds the flip button hidden, inside the header", function () {
    const elements = new PanelBuilder(document, icons).build();

    const header = elements.root.querySelector(".forgejo-ask-header");
    assert.deepStrictEqual([header !== null && header.contains(elements.flip), elements.flip.hidden], [true, true]);
  });

  it("shows Forgejo's gear icon on the settings button", function () {
    const elements = new PanelBuilder(document, icons).build();

    const path = elements.settings.querySelector("svg path");
    if (path === null) {
      assert.fail("the settings button should contain an icon");
    }

    assert.strictEqual(path.getAttribute("d"), OcticonBuilder.GEAR);
  });

  it("puts the minimize button in the header, before the close button", function () {
    const elements = new PanelBuilder(document, icons).build();

    const header = elements.close.parentElement;
    if (header === null) {
      assert.fail("the close button should be in the header");
    }

    const buttons = Array.from(header.children);
    assert.strictEqual(buttons.indexOf(elements.minimize), buttons.indexOf(elements.close) - 1);
  });

  it("builds the header notice hidden", function () {
    const elements = new PanelBuilder(document, icons).build();

    assert.strictEqual(elements.notice.hidden, true);
  });

  it("labels the settings button for screen readers", function () {
    const elements = new PanelBuilder(document, icons).build();

    assert.strictEqual(elements.settings.getAttribute("aria-label"), "Settings");
  });
});
