import assert from "node:assert";
import { describe, it } from "node:test";
import FileCommitReader from "../../src/forgejo/FileCommitReader";
import CreateFileViewPage from "./CreateFileViewPage";

describe("FileCommitReader", function () {
  const reader = new FileCommitReader();
  const repo = { owner: "spike", repo: "p11" };
  const expected = { sha: CreateFileViewPage.SHA, path: "src/lib/math.ts" };

  it("reads sha and path from the Permalink of a branch view", function () {
    const page = new CreateFileViewPage().run();

    assert.deepStrictEqual(reader.read(page, repo), expected);
  });

  it("reads sha and path from the Raw link of a commit view", function () {
    const page = new CreateFileViewPage().run(CreateFileViewPage.COMMIT_ACTIONS);

    assert.deepStrictEqual(reader.read(page, repo), expected);
  });

  it("reads nothing from a commit view opened with a short sha", function () {
    const page = new CreateFileViewPage().run(CreateFileViewPage.SHORT_COMMIT_ACTIONS);

    assert.strictEqual(reader.read(page, repo), undefined);
  });

  it("decodes the path", function () {
    const actions = `<a href="/spike/p11/src/commit/${CreateFileViewPage.SHA}/docs/my%20notes.txt">Permalink</a>`;
    const page = new CreateFileViewPage().run(actions);

    assert.deepStrictEqual(reader.read(page, repo), { sha: CreateFileViewPage.SHA, path: "docs/my notes.txt" });
  });

  it("ignores a link into another repository", function () {
    const actions = `<a href="/spike/demo/src/commit/${CreateFileViewPage.SHA}/src/lib/math.ts">Permalink</a>`;
    const page = new CreateFileViewPage().run(actions);

    assert.strictEqual(reader.read(page, repo), undefined);
  });

  it("ignores a link into a repository whose name starts with this one's", function () {
    const actions = `<a href="/spike/p11x/src/commit/${CreateFileViewPage.SHA}/src/lib/math.ts">Permalink</a>`;
    const page = new CreateFileViewPage().run(actions);

    assert.strictEqual(reader.read(page, repo), undefined);
  });

  it("reads nothing from a folder's README", function () {
    const page = new CreateFileViewPage().run(CreateFileViewPage.BRANCH_ACTIONS, CreateFileViewPage.MARKDOWN, "readme");

    assert.strictEqual(reader.read(page, repo), undefined);
  });
});
