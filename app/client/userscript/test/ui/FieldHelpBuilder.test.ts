import assert from "node:assert";
import { describe, it } from "node:test";
import { parseHTML } from "linkedom";
import FieldHelpBuilder from "../../src/ui/FieldHelpBuilder";

type HelpSetup = {
  parent: HTMLElement;
  control: HTMLElement;
  builder: FieldHelpBuilder;
};

describe("FieldHelpBuilder", function () {
  function setup(): HelpSetup {
    const { document } = parseHTML("<html><body></body></html>");
    const parent = document.createElement("div");
    const control = document.createElement("input");
    return { parent, control, builder: new FieldHelpBuilder(document) };
  }

  it("shows the hint", function () {
    const { parent, control, builder } = setup();

    builder.append(parent, control, { hint: "Short.", details: [] });

    const hint = parent.querySelector(".hint");
    assert.strictEqual(hint === null ? "" : hint.textContent, "Short.");
  });

  it("links the hint to the control", function () {
    const { parent, control, builder } = setup();

    builder.append(parent, control, { hint: "Short.", details: [] });

    const hint = parent.querySelector(".hint");
    assert.strictEqual(control.getAttribute("aria-describedby"), hint === null ? "no hint" : hint.id);
  });

  it("gives each hint its own id", function () {
    const { parent, control, builder } = setup();

    builder.append(parent, control, { hint: "One.", details: [] });
    builder.append(parent, control, { hint: "Two.", details: [] });

    const ids = [...parent.querySelectorAll(".hint")].map((hint) => hint.id);
    assert.strictEqual(new Set(ids).size, 2);
  });

  it("adds no toggle without details", function () {
    const { parent, control, builder } = setup();

    builder.append(parent, control, { hint: "Short.", details: [] });

    assert.strictEqual(parent.querySelector("details") === null, true);
  });

  it("puts each detail in its own paragraph", function () {
    const { parent, control, builder } = setup();

    builder.append(parent, control, { hint: "Short.", details: ["First.", "Second."] });

    const texts = [...parent.querySelectorAll("details p")].map((paragraph) => paragraph.textContent);
    assert.deepStrictEqual(texts, ["First.", "Second."]);
  });

  it("shows a term in bold", function () {
    const { parent, control, builder } = setup();

    builder.append(parent, control, { hint: "Short.", details: [{ term: "PR checkout", text: "reads the PR." }] });

    const bold = parent.querySelector("details p strong");
    assert.strictEqual(bold === null ? "no bold term" : bold.textContent, "PR checkout:");
  });

  it("follows a term with its text", function () {
    const { parent, control, builder } = setup();

    builder.append(parent, control, { hint: "Short.", details: [{ term: "PR checkout", text: "reads the PR." }] });

    const paragraph = parent.querySelector("details p");
    assert.strictEqual(paragraph === null ? "no paragraph" : paragraph.textContent, "PR checkout: reads the PR.");
  });

  it("shows a term as text", function () {
    const { parent, control, builder } = setup();

    builder.append(parent, control, { hint: "Short.", details: [{ term: "<i>x</i>", text: "<b>y</b>" }] });

    assert.strictEqual(parent.querySelector("i, b") === null, true);
  });

  it("keeps the details closed at first", function () {
    const { parent, control, builder } = setup();

    builder.append(parent, control, { hint: "Short.", details: ["First."] });

    const details = parent.querySelector("details");
    assert.strictEqual(details === null ? "no details" : details.hasAttribute("open"), false);
  });

  it("shows details as text", function () {
    const { parent, control, builder } = setup();

    builder.append(parent, control, { hint: "Short.", details: ["<b>bold</b>"] });

    assert.strictEqual(parent.querySelector("b") === null, true);
  });
});
