import assert from "node:assert";
import { describe, it } from "node:test";
import { parseHTML } from "linkedom";
import PrPageReader from "../../src/forgejo/PrPageReader";
import CreateConversationPage from "./CreateConversationPage";

describe("PrPageReader", function () {
  const pages = new CreateConversationPage();
  const reader = new PrPageReader();

  it("reads the title without the PR number", function () {
    const html = pages.run();
    const { document } = parseHTML(html);

    const metadata = reader.read(document);

    assert.strictEqual(metadata.title, "Configurable greeting");
  });

  it("decodes entities in the title", function () {
    const html = pages.run("fix: a &lt; b &amp; c");
    const { document } = parseHTML(html);

    const metadata = reader.read(document);

    assert.strictEqual(metadata.title, "fix: a < b & c");
  });

  it("reads the description as raw Markdown, not the rendered one", function () {
    const html = pages.run();
    const { document } = parseHTML(html);

    const metadata = reader.read(document);

    assert.strictEqual(metadata.description, "Makes it **configurable**.");
  });

  it("keeps the description's line breaks", function () {
    const html = pages.run("t", "## Changes\n- one\n- two");
    const { document } = parseHTML(html);

    const metadata = reader.read(document);

    assert.strictEqual(metadata.description, "## Changes\n- one\n- two");
  });

  it("reads an empty description", function () {
    const html = pages.run("t", "");
    const { document } = parseHTML(html);

    const metadata = reader.read(document);

    assert.strictEqual(metadata.description, "");
  });

  it("uses empty strings on a page without them", function () {
    const { document } = parseHTML("<!DOCTYPE html><html><body><p>Sign in</p></body></html>");

    const metadata = reader.read(document);

    assert.deepStrictEqual(metadata, { title: "", description: "" });
  });
});
