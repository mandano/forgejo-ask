import assert from "node:assert";
import { describe, it } from "node:test";
import { parseHTML } from "linkedom";
import AskStyles from "../../src/ui/AskStyles";

describe("AskStyles", function () {
  it("injects the stylesheet once", function () {
    const { document } = parseHTML("<!DOCTYPE html><html><head></head><body></body></html>");
    const styles = new AskStyles();

    styles.inject(document);
    styles.inject(document);

    assert.strictEqual(document.querySelectorAll("#forgejo-ask-styles").length, 1);
  });

  it("hides hidden panel buttons more specifically than Forgejo's .ui.button", function () {
    assert.match(AskStyles.CSS, /\.forgejo-ask-panel \.forgejo-ask-actions button\[hidden\] \{ display: none; \}/);
  });
});
