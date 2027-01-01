import assert from "node:assert";
import { describe, it } from "node:test";
import CreateFileLocationReader from "./CreateFileLocationReader";
import CreateFileViewPage from "./CreateFileViewPage";

describe("FileLocationReader", function () {
  const reader = new CreateFileLocationReader().run();
  const sha = CreateFileViewPage.SHA;
  const path = "src/lib/math.ts";

  it("reads a branch whose name holds a slash", function () {
    const page = new CreateFileViewPage().run();

    const location = reader.read("/spike/p11/src/branch/feat/x/src/lib/math.ts", page);

    assert.deepStrictEqual(location, { kind: "file", owner: "spike", repo: "p11", refKind: "branch", ref: "feat/x", sha, path });
  });

  it("reads a tag whose name holds a slash", function () {
    const page = new CreateFileViewPage().run();

    const location = reader.read("/spike/p11/src/tag/release/2.0/src/lib/math.ts", page);

    assert.deepStrictEqual(location, { kind: "file", owner: "spike", repo: "p11", refKind: "tag", ref: "release/2.0", sha, path });
  });

  it("reads a commit view with its full sha as the ref", function () {
    const page = new CreateFileViewPage().run(CreateFileViewPage.COMMIT_ACTIONS);

    const location = reader.read(`/spike/p11/src/commit/${sha}/src/lib/math.ts`, page);

    assert.deepStrictEqual(location, { kind: "file", owner: "spike", repo: "p11", refKind: "commit", ref: sha, path, sha });
  });

  it("reads nothing from a commit view opened with a short sha", function () {
    const page = new CreateFileViewPage().run(CreateFileViewPage.SHORT_COMMIT_ACTIONS);

    assert.strictEqual(reader.read("/spike/p11/src/commit/c22a0cc/src/lib/math.ts", page), undefined);
  });

  it("reads nothing when the URL names another commit than the page's links", function () {
    const page = new CreateFileViewPage().run(CreateFileViewPage.COMMIT_ACTIONS);
    const other = "23c072256a73d2843b3f915a9aa19aca3071a605";

    assert.strictEqual(reader.read(`/spike/p11/src/commit/${other}/src/lib/math.ts`, page), undefined);
  });

  it("reads nothing when the URL doesn't end with the page's path", function () {
    const page = new CreateFileViewPage().run();

    assert.strictEqual(reader.read("/spike/p11/src/branch/feat/x/src/lib/other.ts", page), undefined);
  });

  it("reads nothing when the URL holds the path but no ref", function () {
    const page = new CreateFileViewPage().run();

    assert.strictEqual(reader.read("/spike/p11/src/branch/src/lib/math.ts", page), undefined);
  });

  it("reads nothing from a folder's page with a README", function () {
    const page = new CreateFileViewPage().run(CreateFileViewPage.BRANCH_ACTIONS, CreateFileViewPage.MARKDOWN, "readme");

    assert.strictEqual(reader.read("/spike/p11/src/branch/feat/x/src/lib", page), undefined);
  });
});
