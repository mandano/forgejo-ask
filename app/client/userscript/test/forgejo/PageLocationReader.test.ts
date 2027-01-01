import assert from "node:assert";
import { describe, it } from "node:test";
import CommitLocationParser from "../../src/forgejo/CommitLocationParser";
import CommitShaReader from "../../src/forgejo/CommitShaReader";
import PageLocationReader from "../../src/forgejo/PageLocationReader";
import PrLocationParser from "../../src/forgejo/PrLocationParser";
import CreateCommitPage from "./CreateCommitPage";
import CreateDiffPage from "./CreateDiffPage";
import CreateFileLocationReader from "./CreateFileLocationReader";
import CreateFileViewPage from "./CreateFileViewPage";
import CreatePrCommitPage from "./CreatePrCommitPage";

describe("PageLocationReader", function () {
  const reader = new PageLocationReader(new PrLocationParser(), new CommitLocationParser(), new CommitShaReader(), new CreateFileLocationReader().run());

  it("reads a PR's files page", function () {
    const page = new CreateDiffPage().run();

    assert.deepStrictEqual(reader.read("/spike/demo/pulls/1/files", page), { kind: "pr", owner: "spike", repo: "demo", number: 1 });
  });

  it("reads a commit page with the full sha from the page", function () {
    const page = new CreateCommitPage().run();

    assert.deepStrictEqual(reader.read("/spike/p11/commit/23c0722", page), { kind: "commit", owner: "spike", repo: "p11", sha: CreateCommitPage.SHA });
  });

  it("reads a commit opened in a PR as the commit's page, so both show the same threads", function () {
    const page = new CreatePrCommitPage().run();

    const location = reader.read(`/spike/demo/pulls/1/commits/${CreatePrCommitPage.SHA}`, page);

    assert.deepStrictEqual(location, { kind: "commit", owner: "spike", repo: "demo", sha: CreatePrCommitPage.SHA });
  });

  it("reads nothing from a commit page without the full sha", function () {
    const page = new CreateCommitPage().run(undefined, false);

    assert.strictEqual(reader.read("/spike/p11/commit/23c0722", page), undefined);
  });

  it("reads a file view", function () {
    const page = new CreateFileViewPage().run();

    const location = reader.read("/spike/p11/src/branch/feat/x/src/lib/math.ts", page);

    assert.deepStrictEqual(location, {
      kind: "file",
      owner: "spike",
      repo: "p11",
      refKind: "branch",
      ref: "feat/x",
      sha: CreateFileViewPage.SHA,
      path: "src/lib/math.ts",
    });
  });

  it("reads nothing from another page", function () {
    const page = new CreateDiffPage().run();

    assert.strictEqual(reader.read("/spike/demo/pulls/1", page), undefined);
  });
});
