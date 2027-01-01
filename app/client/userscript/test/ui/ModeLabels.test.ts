import assert from "node:assert";
import { describe, it } from "node:test";
import ModeLabels from "../../src/ui/ModeLabels";
import OutageLabels from "../../src/ui/OutageLabels";

describe("ModeLabels", function () {
  const outages = new OutageLabels();
  const labels = new ModeLabels(outages);

  it("names the diff mode", function () {
    assert.strictEqual(labels.text("diff"), "only the diff");
  });

  it("names the diff mode as given, for what it sends on a page", function () {
    const fileLabels = new ModeLabels(outages, "only this file");

    assert.deepStrictEqual([fileLabels.text("diff"), fileLabels.defaultText("diff", undefined)],["only this file", "only this file (default)"]);
  });

  it("names the checkout mode", function () {
    assert.strictEqual(labels.text("checkout"), "checkout");
  });

  it("names the working-copy mode", function () {
    assert.strictEqual(labels.text("working-copy"), "your working copy");
  });

  it("names the backend's default mode as the default", function () {
    assert.strictEqual(labels.defaultText("checkout", undefined), "checkout (default)");
  });

  it("says the default is unknown while the backend isn't reached", function () {
    assert.strictEqual(labels.defaultText(undefined, "unreachable"), "default (backend not reached)");
  });

  it("says the default is unknown because the backend rejected the secret", function () {
    assert.strictEqual(labels.defaultText(undefined, "secret-rejected"), "default (secret rejected)");
  });

  it("names the mode the repository falls back to", function () {
    assert.strictEqual(labels.sameAsAbove("diff"), "same as above (only the diff)");
  });

  it("names no fallback mode while it is unknown", function () {
    assert.strictEqual(labels.sameAsAbove(undefined), "same as above");
  });
});
