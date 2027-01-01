import assert from "node:assert";
import { describe, it } from "node:test";
import { parseHTML } from "linkedom";
import OcticonBuilder from "../../src/ui/OcticonBuilder";
import PanelBuilder from "../../src/ui/PanelBuilder";
import type PanelElementsDto from "../../src/ui/PanelElementsDto";
import PanelMinimizer from "../../src/ui/PanelMinimizer";
import DispatchClick from "./DispatchClick";

describe("PanelMinimizer", function () {
  const click = new DispatchClick();

  function setup(): { elements: PanelElementsDto; minimizer: PanelMinimizer } {
    const { document } = parseHTML("<!DOCTYPE html><html><body></body></html>");
    const elements = new PanelBuilder(document, new OcticonBuilder(document)).build();
    document.body.append(elements.root);
    const minimizer = new PanelMinimizer(elements);
    return { elements, minimizer };
  }

  it("starts expanded", function () {
    const { elements, minimizer } = setup();

    assert.deepStrictEqual([minimizer.isMinimized, elements.root.classList.contains(PanelMinimizer.MINIMIZED_CLASS)], [false, false]);
  });

  it("labels the button to minimize", function () {
    const { elements } = setup();

    assert.strictEqual(elements.minimize.getAttribute("aria-label"), "Minimize");
  });

  it("minimizes on a click", function () {
    const { elements, minimizer } = setup();

    click.run(elements.minimize);

    assert.deepStrictEqual([minimizer.isMinimized, elements.root.classList.contains(PanelMinimizer.MINIMIZED_CLASS)], [true, true]);
  });

  it("labels the button to restore while minimized", function () {
    const { elements } = setup();

    click.run(elements.minimize);

    assert.deepStrictEqual([elements.minimize.getAttribute("aria-label"), elements.minimize.getAttribute("aria-expanded")], ["Restore", "false"]);
  });

  it("restores on a second click", function () {
    const { elements, minimizer } = setup();
    click.run(elements.minimize);

    click.run(elements.minimize);

    assert.strictEqual(minimizer.isMinimized, false);
  });

  it("restores on a click on the title", function () {
    const { elements, minimizer } = setup();
    click.run(elements.minimize);

    click.run(elements.title);

    assert.strictEqual(minimizer.isMinimized, false);
  });

  it("stays expanded on a click on the title", function () {
    const { elements, minimizer } = setup();

    click.run(elements.title);

    assert.strictEqual(minimizer.isMinimized, false);
  });

  it("keeps the thread's text while minimized", function () {
    const { elements } = setup();
    elements.title.textContent = "src/a.ts · line 3";
    elements.input.value = "half a question";

    click.run(elements.minimize);

    assert.deepStrictEqual([elements.title.textContent, elements.input.value], ["src/a.ts · line 3", "half a question"]);
  });

  it("expands when asked to", function () {
    const { elements, minimizer } = setup();
    click.run(elements.minimize);

    minimizer.expand();

    assert.strictEqual(elements.root.classList.contains(PanelMinimizer.MINIMIZED_CLASS), false);
  });

  it("tells that an answer is arriving while minimized", function () {
    const { elements, minimizer } = setup();
    minimizer.setActivity(true, "");

    click.run(elements.minimize);

    assert.deepStrictEqual([elements.notice.hidden, elements.notice.textContent], [false, PanelMinimizer.ANSWERING]);
  });

  it("hides the notice while expanded", function () {
    const { elements, minimizer } = setup();

    minimizer.setActivity(true, "");

    assert.strictEqual(elements.notice.hidden, true);
  });

  it("hides the notice once the answer is done", function () {
    const { elements, minimizer } = setup();
    minimizer.setActivity(true, "");
    click.run(elements.minimize);

    minimizer.setActivity(false, "");

    assert.strictEqual(elements.notice.hidden, true);
  });

  it("shows the status while minimized", function () {
    const { elements, minimizer } = setup();
    click.run(elements.minimize);

    minimizer.setActivity(false, "The backend is not reachable.");

    assert.deepStrictEqual([elements.notice.hidden, elements.notice.textContent], [false, "The backend is not reachable."]);
  });

  it("marks the status as such", function () {
    const { elements, minimizer } = setup();
    click.run(elements.minimize);

    minimizer.setActivity(false, "The backend is not reachable.");

    assert.strictEqual(elements.notice.classList.contains(PanelMinimizer.STATUS_CLASS), true);
  });

  it("puts the whole status in the notice's tooltip", function () {
    const { elements, minimizer } = setup();
    click.run(elements.minimize);

    minimizer.setActivity(false, "The backend is not reachable.");

    assert.strictEqual(elements.notice.title, "The backend is not reachable.");
  });

  it("prefers an arriving answer to the status", function () {
    const { elements, minimizer } = setup();
    click.run(elements.minimize);

    minimizer.setActivity(true, "No comment button.");

    assert.deepStrictEqual([elements.notice.textContent, elements.notice.classList.contains(PanelMinimizer.STATUS_CLASS)], [PanelMinimizer.ANSWERING, false]);
  });
});
