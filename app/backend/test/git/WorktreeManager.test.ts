import assert from "node:assert";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, describe, it } from "node:test";
import DataPaths from "../../src/files/DataPaths";
import NodeFileSystem from "../../src/files/NodeFileSystem";
import GitRunner from "../../src/git/GitRunner";
import WorktreeManager from "../../src/git/WorktreeManager";
import CreateTempDir from "../files/CreateTempDir";
import CreateOriginRepo from "./CreateOriginRepo";
import CreateRepoCache from "./CreateRepoCache";

describe("WorktreeManager", function () {
  const temp = new CreateTempDir();
  const git = new GitRunner(process.env);
  const files = new NodeFileSystem();

  afterEach(async function () {
    await temp.remove();
  });

  async function setUp(): Promise<{ worktrees: WorktreeManager; sha: string; paths: DataPaths }> {
    const origin = await temp.run();
    const dataDir = await temp.run();
    await new CreateOriginRepo().run(origin);
    const paths = new DataPaths(dataDir);
    const cache = new CreateRepoCache().run(dataDir, origin);
    const sha = await cache.fetchPullHead("spike/demo", 1);
    return { worktrees: new WorktreeManager(git, files, paths), sha, paths };
  }

  it("checks out the commit", async function () {
    const { worktrees, sha } = await setUp();

    const worktree = await worktrees.ensure("spike/demo", sha);

    assert.strictEqual(await readFile(join(worktree, "a.ts"), "utf8"), "export const a = 1;\n");
  });

  it("reuses an existing worktree", async function () {
    const { worktrees, sha } = await setUp();
    const first = await worktrees.ensure("spike/demo", sha);

    const second = await worktrees.ensure("spike/demo", sha);

    assert.strictEqual(second, first);
  });

  it("removes the checkout", async function () {
    const { worktrees, sha } = await setUp();
    const worktree = await worktrees.ensure("spike/demo", sha);

    await worktrees.remove("spike/demo", worktree);

    assert.strictEqual(await worktrees.exists(worktree), false);
  });

  it("removes git's record of the worktree", async function () {
    const { worktrees, sha, paths } = await setUp();
    const worktree = await worktrees.ensure("spike/demo", sha);

    await worktrees.remove("spike/demo", worktree);

    const list = await git.run(["-C", paths.repoDir("spike/demo"), "worktree", "list", "--porcelain"]);
    assert.doesNotMatch(list, new RegExp(worktree));
  });

  it("can check out the commit again after removing it", async function () {
    const { worktrees, sha } = await setUp();
    const worktree = await worktrees.ensure("spike/demo", sha);
    await worktrees.remove("spike/demo", worktree);

    const again = await worktrees.ensure("spike/demo", sha);

    assert.strictEqual(await worktrees.exists(again), true);
  });
});
