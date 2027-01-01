import assert from "node:assert";
import { describe, it } from "node:test";
import CommitMessageReader from "../../src/forgejo/CommitMessageReader";
import CreateCommitPage from "./CreateCommitPage";

describe("CommitMessageReader", function () {
  const reader = new CommitMessageReader();

  it("reads the title and the body", function () {
    const page = new CreateCommitPage().run();

    assert.deepStrictEqual(reader.read(page), {
      title: "Refactor math helpers",
      message: "Split add and clamp into named steps, add square.\n\nNotes changed too.",
    });
  });

  it("reads an empty body when the message has only a title", function () {
    const page = new CreateCommitPage().run(false);

    assert.strictEqual(reader.read(page).message, "");
  });

  it("reads the title from its attribute, not from links in the text", function () {
    const page = new CreateCommitPage().run();
    const summary = page.querySelector(".commit-summary");
    if (summary === null) {
      assert.fail("fixture has no summary");
    }
    summary.setAttribute("title", "Fix #3");
    summary.innerHTML = 'Fix <a href="/spike/p11/issues/3">#3</a> …';

    assert.strictEqual(reader.read(page).title, "Fix #3");
  });

  it("reads empty strings from a page without a header", function () {
    const page = new CreateCommitPage().run();
    page.querySelector(".commit-header")?.remove();

    assert.deepStrictEqual(reader.read(page), { title: "", message: "" });
  });
});
