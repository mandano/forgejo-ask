import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import StoreListing from "../../src/listing/StoreListing";
import CreateStoreListing from "./CreateStoreListing";

describe("StoreListing", function () {
  const createStoreListing = new CreateStoreListing();

  it("answers the text block of a section", function () {
    const listing = createStoreListing.run({ Summary: "A summary.", Description: "A description." });

    assert.strictEqual(listing.section("Description"), "A description.");
  });

  it("keeps the lines and empty lines of a block", function () {
    const listing = createStoreListing.run({ Description: "One.\n\n- two\n- three" });

    assert.strictEqual(listing.section("Description"), "One.\n\n- two\n- three");
  });

  it("leaves out the explanation above the block", function () {
    const listing = createStoreListing.run({ Summary: "A summary." });

    assert.ok(!listing.section("Summary").includes("An explanation."));
  });

  it("refuses a section the file doesn't have", function () {
    const listing = createStoreListing.run({ Summary: "A summary." });

    assert.throws(() => listing.section("Homepage"), /no section "Homepage"/);
  });

  it("doesn't take the block of the next section for a section without one", function () {
    const listing = new StoreListing("## Summary\n\nNo block.\n\n## Description\n\n```text\nA description.\n```\n");

    assert.throws(() => listing.section("Summary"), /section "Summary" has no text block/);
  });

  it("refuses a block that isn't closed", function () {
    const listing = new StoreListing("## Summary\n\n```text\nA summary.\n");

    assert.throws(() => listing.section("Summary"), /section "Summary" has no text block/);
  });
});

describe("store-listing.md", function () {
  const workspace = path.join(import.meta.dirname, "../..");
  const root = path.join(workspace, "../../../..");
  const markdown = fs.readFileSync(path.join(workspace, "store-listing.md"), "utf8");
  const listing = new StoreListing(markdown);

  it("has a summary within Mozilla's 250 characters", function () {
    assert.ok(listing.section("Summary").length <= 250);
  });

  it("has the description's privacy paragraphs as its privacy policy", function () {
    const description = listing.section("Description");

    assert.ok(description.includes(`PRIVACY\n\n${listing.section("Privacy policy")}\n`));
  });

  it("repeats every line of the additional permission in the licence text", function () {
    const exception = fs.readFileSync(path.join(root, "LICENSE-EXCEPTION.md"), "utf8");
    const lines = exception.replaceAll("`", "").split("\n");
    const start = lines.findIndex((line) => line.startsWith("If you modify this Program"));
    const permission = lines.slice(start).filter((line) => line !== "");
    const text = listing.section("Licence text").split("\n");
    const missing = permission.filter((line) => !text.includes(line));

    assert.deepStrictEqual([start === -1, missing], [false, []]);
  });
});
