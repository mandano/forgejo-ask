import assert from "node:assert";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, describe, it } from "node:test";
import type TargetDto from "@forgejo-ask/shared/TargetDto";
import GitAuth from "../../src/git/GitAuth";
import GitRunner from "../../src/git/GitRunner";
import PullHeadLookup from "../../src/git/PullHeadLookup";
import TargetCommitLookup from "../../src/git/TargetCommitLookup";
import LocalGitReader from "../../src/workingcopy/LocalGitReader";
import WorkingCopyStateReader from "../../src/workingcopy/WorkingCopyStateReader";
import CreateTempDir from "../files/CreateTempDir";
import CreateLocalClone from "../git/CreateLocalClone";
import CreateOriginRepo from "../git/CreateOriginRepo";
import CreateRepoSnapshot from "../git/CreateRepoSnapshot";
import CreateForgejoInstances from "../forgejo/CreateForgejoInstances";

describe("WorkingCopyStateReader", function () {
  const prTarget: TargetDto = { kind: "pr", pr: 1, title: "t", description: "d" };
  const temp = new CreateTempDir();
  const git = new GitRunner({ ...process.env, GIT_AUTHOR_NAME: "T", GIT_AUTHOR_EMAIL: "t@example.org", GIT_COMMITTER_NAME: "T", GIT_COMMITTER_EMAIL: "t@example.org" });

  afterEach(async function () {
    await temp.remove();
  });

  type Setup = { reader: WorkingCopyStateReader; folder: string; prHead: string };

  /** A clone at the PR head of an origin, as a developer would have it. */
  async function createSetup(): Promise<Setup> {
    const origin = await temp.run();
    const prHead = await new CreateOriginRepo().run(origin);
    const folder = join(await temp.run(), "demo");
    await new CreateLocalClone().run(origin, folder);
    const heads = new PullHeadLookup(git, new GitAuth([]), new CreateForgejoInstances().run(`file://${origin}`));
    return { reader: new WorkingCopyStateReader(new LocalGitReader(git), new TargetCommitLookup(heads)), folder, prHead };
  }

  it("reads the commit the working copy is on", async function () {
    const { reader, folder, prHead } = await createSetup();

    const state = await reader.read(folder, "spike/demo", prTarget);

    assert.strictEqual(state.head, prHead);
  });

  it("reads the branch the working copy is on", async function () {
    const { reader, folder } = await createSetup();

    const state = await reader.read(folder, "spike/demo", prTarget);

    assert.strictEqual(state.branch, "main");
  });

  it("reads no branch for a detached HEAD", async function () {
    const { reader, folder } = await createSetup();
    await git.run(["-C", folder, "checkout", "--quiet", "--detach"]);

    const state = await reader.read(folder, "spike/demo", prTarget);

    assert.strictEqual(state.branch, undefined);
  });

  it("reads the PR head from Forgejo", async function () {
    const { reader, folder, prHead } = await createSetup();

    const state = await reader.read(folder, "spike/demo", prTarget);

    assert.strictEqual(state.targetCommit, prHead);
  });

  it("names the target's kind", async function () {
    const { reader, folder } = await createSetup();

    const state = await reader.read(folder, "spike/demo", prTarget);

    assert.strictEqual(state.targetKind, "pr");
  });

  it("takes a commit target's sha as it is", async function () {
    const { reader, folder } = await createSetup();
    const sha = "c".repeat(40);

    const state = await reader.read(folder, "spike/demo", { kind: "commit", sha, title: "t", message: "" });

    assert.strictEqual(state.targetCommit, sha);
  });

  it("lists tracked files with uncommitted changes", async function () {
    const { reader, folder } = await createSetup();
    await writeFile(join(folder, "a.ts"), "export const a = 2;\n");

    const state = await reader.read(folder, "spike/demo", prTarget);

    assert.deepStrictEqual(state.changedFiles, ["a.ts"]);
  });

  it("lists a renamed file under its new name", async function () {
    const { reader, folder } = await createSetup();
    await git.run(["-C", folder, "mv", "a.ts", "b c.ts"]);

    const state = await reader.read(folder, "spike/demo", prTarget);

    assert.deepStrictEqual(state.changedFiles, ["b c.ts"]);
  });

  it("doesn't list untracked files", async function () {
    const { reader, folder } = await createSetup();
    await writeFile(join(folder, ".env"), "TOKEN=SECRET\n");

    const state = await reader.read(folder, "spike/demo", prTarget);

    assert.deepStrictEqual(state.changedFiles, []);
  });

  it("lists at most twenty changed files", async function () {
    const { reader, folder } = await createSetup();
    for (let index = 0; index < 21; index++) {
      await writeFile(join(folder, `f${index}.ts`), "x\n");
    }
    await git.run(["-C", folder, "add", "."]);

    const state = await reader.read(folder, "spike/demo", prTarget);

    assert.deepStrictEqual([state.changedFiles.length, state.moreChanged], [20, true]);
  });

  it("leaves out what it can't read", async function () {
    const { reader } = await createSetup();
    const empty = await temp.run();

    const state = await reader.read(empty, "spike/demo", { ...prTarget, pr: 3 });

    assert.deepStrictEqual(state, { targetKind: "pr", changedFiles: [], moreChanged: false });
  });

  it("leaves the working copy unchanged, even with uncommitted changes", async function () {
    const { reader, folder } = await createSetup();
    await writeFile(join(folder, "a.ts"), "export const a = 2;\n");
    const snapshot = new CreateRepoSnapshot();
    const before = await snapshot.run(folder);

    await reader.read(folder, "spike/demo", prTarget);

    assert.strictEqual(await snapshot.run(folder), before);
  });
});
