import assert from "node:assert";
import { describe, it } from "node:test";
import { parseHTML } from "linkedom";
import type TrustDialogElementsDto from "../../src/ui/TrustDialogElementsDto";
import TrustDialogBuilder from "../../src/ui/TrustDialogBuilder";

describe("TrustDialogBuilder", function () {
  function build(origin: string): TrustDialogElementsDto {
    const { document } = parseHTML("<html><body></body></html>");
    const builder = new TrustDialogBuilder(document);
    return builder.build(document.body, origin);
  }

  it("asks about the origin", function () {
    const { dialog } = build("https://codeberg.org");

    const question = dialog.querySelector("p");
    assert.strictEqual(question === null ? "" : question.textContent, "Do you want to trust https://codeberg.org?");
  });

  it("shows the origin in bold", function () {
    const { dialog } = build("https://codeberg.org");

    const name = dialog.querySelector("strong");
    assert.strictEqual(name === null ? "" : name.textContent, "https://codeberg.org");
  });

  it("says what is sent", function () {
    const { dialog } = build("https://codeberg.org");

    assert.ok(dialog.textContent.includes(TrustDialogBuilder.NOTE));
  });

  it("offers Cancel, Off on this site and Trust", function () {
    const { dialog } = build("https://codeberg.org");

    const labels = Array.from(dialog.querySelectorAll("button"), (button) => button.textContent);
    assert.deepStrictEqual(labels, ["Cancel", "Off on this site", "Trust"]);
  });
});
