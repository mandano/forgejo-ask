import assert from "node:assert";
import { describe, it } from "node:test";
import { parseHTML } from "linkedom";
import OcticonBuilder from "../../src/ui/OcticonBuilder";

describe("OcticonBuilder", function () {
  const { document } = parseHTML("<!DOCTYPE html><html><body></body></html>");

  it("draws the given path", function () {
    const svg = new OcticonBuilder(document).build("M0 0h16v16H0z");

    const path = svg.querySelector("path");
    if (path === null) {
      assert.fail("the icon should contain a path");
    }

    assert.strictEqual(path.getAttribute("d"), "M0 0h16v16H0z");
  });

  it("uses Forgejo's 16 by 16 octicon size", function () {
    const svg = new OcticonBuilder(document).build(OcticonBuilder.GEAR);

    assert.deepStrictEqual([svg.getAttribute("viewBox"), svg.getAttribute("width"), svg.getAttribute("height")], ["0 0 16 16", "16", "16"]);
  });

  it("hides the icon from screen readers", function () {
    const svg = new OcticonBuilder(document).build(OcticonBuilder.GEAR);

    assert.strictEqual(svg.getAttribute("aria-hidden"), "true");
  });
});
