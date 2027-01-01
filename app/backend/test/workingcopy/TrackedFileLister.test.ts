import assert from "node:assert";
import { afterEach, describe, it } from "node:test";
import GitRunner from "../../src/git/GitRunner";
import LocalGitReader from "../../src/workingcopy/LocalGitReader";
import TrackedFileLister from "../../src/workingcopy/TrackedFileLister";
import CreateTempDir from "../files/CreateTempDir";
import CreateRepoSnapshot from "../git/CreateRepoSnapshot";
import CreateWorkingCopy from "./CreateWorkingCopy";

describe("TrackedFileLister", function () {
  const temp = new CreateTempDir();
  const lister = new TrackedFileLister(new LocalGitReader(new GitRunner(process.env)));

  afterEach(async function () {
    await temp.remove();
  });

  it("lists the tracked files", async function () {
    const { folder } = await new CreateWorkingCopy().run(await temp.run());

    const tracked = await lister.list(folder);

    assert.deepStrictEqual([tracked.hasFile("src/a.ts"), tracked.hasFile("link-out")], [true, true]);
  });

  it("doesn't list ignored files", async function () {
    const { folder } = await new CreateWorkingCopy().run(await temp.run());

    const tracked = await lister.list(folder);

    assert.deepStrictEqual([tracked.hasFile(".env"), tracked.hasFile("build/out.js")], [false, false]);
  });

  it("doesn't list untracked files", async function () {
    const { folder } = await new CreateWorkingCopy().run(await temp.run());

    const tracked = await lister.list(folder);

    assert.strictEqual(tracked.hasFile("notes.txt"), false);
  });

  it("leaves the working copy unchanged", async function () {
    const { folder } = await new CreateWorkingCopy().run(await temp.run());
    const snapshot = new CreateRepoSnapshot();
    const before = await snapshot.run(folder);

    await lister.list(folder);

    assert.strictEqual(await snapshot.run(folder), before);
  });
});
