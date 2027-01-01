import assert from "node:assert";
import { describe, it } from "node:test";
import ListingMetadata from "../../src/listing/ListingMetadata";
import CreateStoreListing from "./CreateStoreListing";

describe("ListingMetadata", function () {
  const sections = {
    Summary: "A summary.",
    Description: "A description.",
    "Privacy policy": "A policy.",
    Homepage: "https://forgejo-ask.example",
    "Licence name": "A licence",
    "Licence text": "Its text.",
    "Note for the reviewer": "Build it from firefox-extension@{version}, the tag of {version}.",
  };
  const listing = new CreateStoreListing().run(sections);
  const metadata = new ListingMetadata(listing).run("1.2.3");

  it("puts the add-on into the category for web development", function () {
    assert.deepStrictEqual(metadata.categories, ["web-development"]);
  });

  it("sends the listing's texts in English", function () {
    assert.deepStrictEqual(
      [metadata.summary, metadata.description, metadata.privacy_policy, metadata.homepage],
      [{ "en-US": "A summary." }, { "en-US": "A description." }, { "en-US": "A policy." }, { "en-US": "https://forgejo-ask.example" }],
    );
  });

  it("names a licence of its own, with its text", function () {
    assert.deepStrictEqual(metadata.version.custom_license, { name: { "en-US": "A licence" }, text: { "en-US": "Its text." } });
  });

  it("puts the submitted version into the note for the reviewer", function () {
    assert.strictEqual(metadata.version.approval_notes, "Build it from firefox-extension@1.2.3, the tag of 1.2.3.");
  });

  it("refuses a listing without one of the texts", function () {
    const incomplete = new CreateStoreListing().run({ Summary: "A summary." });

    assert.throws(() => new ListingMetadata(incomplete).run("1.2.3"), /no section/);
  });
});
