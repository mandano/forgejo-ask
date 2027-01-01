import assert from "node:assert";
import { describe, it } from "node:test";
import CommitShaReader from "../../src/forgejo/CommitShaReader";
import CreateCommitPage from "./CreateCommitPage";
import CreatePrCommitPage from "./CreatePrCommitPage";

describe("CommitShaReader", function () {
  const reader = new CommitShaReader();
  const repo = { owner: "spike", repo: "p11" };

  it("reads the full sha though the URL holds a short one", function () {
    const page = new CreateCommitPage().run();

    assert.strictEqual(reader.read(page, repo), CreateCommitPage.SHA);
  });

  it("falls back to the diff download link", function () {
    const page = new CreateCommitPage().run();
    page.querySelector(".commit-header-buttons a")?.remove();

    assert.strictEqual(reader.read(page, repo), CreateCommitPage.SHA);
  });

  it("reads the sha label's link on a commit opened in a PR", function () {
    const page = new CreatePrCommitPage().run();

    assert.strictEqual(reader.read(page, { owner: "spike", repo: "demo" }), CreatePrCommitPage.SHA);
  });

  // The fixture's parent label is a link too, so this also shows that a parent is never taken for the commit.
  it("finds nothing without either link", function () {
    const page = new CreateCommitPage().run(undefined, false);

    assert.strictEqual(reader.read(page, repo), undefined);
  });

  it("ignores a link into another repository", function () {
    const page = new CreateCommitPage().run();

    assert.strictEqual(reader.read(page, { owner: "spike", repo: "demo" }), undefined);
  });

  it("reads a 64-digit sha", function () {
    const page = new CreateCommitPage().run(undefined, false);
    const sha = "a".repeat(64);
    page.querySelector(".commit-header-buttons")?.insertAdjacentHTML("beforeend", `<a href="/spike/p11/src/commit/${sha}">Browse source</a>`);

    assert.strictEqual(reader.read(page, repo), sha);
  });

  it("ignores a link that ends in a path", function () {
    const page = new CreateCommitPage().run(undefined, false);
    page.querySelector(".commit-header-buttons")?.insertAdjacentHTML("beforeend", `<a href="/spike/p11/src/commit/${CreateCommitPage.SHA}/docs">Browse</a>`);

    assert.strictEqual(reader.read(page, repo), undefined);
  });
});
