import assert from "node:assert";
import { rm } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, describe, it } from "node:test";
import DataPaths from "../../src/files/DataPaths";
import NodeFileSystem from "../../src/files/NodeFileSystem";
import GitRunner from "../../src/git/GitRunner";
import type RepoCache from "../../src/git/RepoCache";
import CreateTempDir from "../files/CreateTempDir";
import Logger from "../logging/Logger";
import CreateLocalClone from "./CreateLocalClone";
import CreateOriginRepo from "./CreateOriginRepo";
import CreateRepoCache from "./CreateRepoCache";

describe("RepoCache", function () {
  const temp = new CreateTempDir();
  const git = new GitRunner(process.env);

  afterEach(async function () {
    await temp.remove();
  });

  async function setUp(logger = new Logger()): Promise<{ cache: RepoCache; sha: string; dataDir: string; origin: string }> {
    const origin = await temp.run();
    const dataDir = await temp.run();
    const sha = await new CreateOriginRepo().run(origin);
    const cache = new CreateRepoCache().run(dataDir, origin, logger);
    return { cache, sha, dataDir, origin };
  }

  async function createLocalClone(origin: string): Promise<string> {
    const folder = join(await temp.run(), "demo");
    await new CreateLocalClone().run(origin, folder);
    return folder;
  }

  it("fetches the PR head and returns its sha", async function () {
    const { cache, sha } = await setUp();

    const fetched = await cache.fetchPullHead("http://localhost:3000/spike/demo", 1);

    assert.strictEqual(fetched, sha);
  });

  it("fetches only the PR head commit without a local clone", async function () {
    const { cache, dataDir } = await setUp();

    await cache.fetchPullHead("http://localhost:3000/spike/demo", 1);

    const bare = new DataPaths(dataDir).repoDir("http://localhost:3000/spike/demo");
    assert.strictEqual(await git.run(["-C", bare, "rev-parse", "--is-shallow-repository"]), "true");
  });

  it("reuses the bare clone for the next fetch", async function () {
    const { cache, sha } = await setUp();
    await cache.fetchPullHead("http://localhost:3000/spike/demo", 1);

    const fetched = await cache.fetchPullHead("http://localhost:3000/spike/demo", 1);

    assert.strictEqual(fetched, sha);
  });

  it("keeps no credentials in the clone's remote URL", async function () {
    const { cache, dataDir } = await setUp();
    await cache.fetchPullHead("http://localhost:3000/spike/demo", 1);

    const bare = new DataPaths(dataDir).repoDir("http://localhost:3000/spike/demo");
    const url = await git.run(["-C", bare, "remote", "get-url", "origin"]);

    assert.doesNotMatch(url, /@/);
  });

  it("rejects a PR that doesn't exist", async function () {
    const { cache } = await setUp();

    await assert.rejects(cache.fetchPullHead("http://localhost:3000/spike/demo", 2), /git fetch failed/);
  });

  it("puts the clone below the data folder", async function () {
    const { cache, dataDir } = await setUp();

    await cache.fetchPullHead("http://localhost:3000/spike/demo", 1);

    const bare = new DataPaths(dataDir).repoDir("http://localhost:3000/spike/demo");
    const head = await new NodeFileSystem().exists(join(bare, "HEAD"));
    assert.strictEqual(head, true);
  });

  it("deletes the bare clone", async function () {
    const { cache, dataDir } = await setUp();
    await cache.fetchPullHead("http://localhost:3000/spike/demo", 1);

    await cache.remove("http://localhost:3000/spike/demo");

    const bare = new DataPaths(dataDir).repoDir("http://localhost:3000/spike/demo");
    assert.strictEqual(await new NodeFileSystem().exists(bare), false);
  });

  it("deletes the record with the bare clone", async function () {
    const { cache, dataDir } = await setUp();
    await cache.markUsed("http://localhost:3000/spike/demo", true);
    await cache.fetchPullHead("http://localhost:3000/spike/demo", 1);

    await cache.remove("http://localhost:3000/spike/demo");

    const record = new DataPaths(dataDir).repoRecordFile("http://localhost:3000/spike/demo");
    assert.strictEqual(await new NodeFileSystem().exists(record), false);
  });

  it("deletes a clone that isn't kept on release", async function () {
    const { cache, dataDir } = await setUp();
    await cache.markUsed("http://localhost:3000/spike/demo", false);
    await cache.fetchPullHead("http://localhost:3000/spike/demo", 1);

    await cache.release("http://localhost:3000/spike/demo");

    const bare = new DataPaths(dataDir).repoDir("http://localhost:3000/spike/demo");
    assert.strictEqual(await new NodeFileSystem().exists(bare), false);
  });

  it("deletes a clone without a record on release", async function () {
    const { cache, dataDir } = await setUp();
    await cache.fetchPullHead("http://localhost:3000/spike/demo", 1);

    await cache.release("http://localhost:3000/spike/demo");

    const bare = new DataPaths(dataDir).repoDir("http://localhost:3000/spike/demo");
    assert.strictEqual(await new NodeFileSystem().exists(bare), false);
  });

  it("keeps a kept clone on release", async function () {
    const { cache, dataDir } = await setUp();
    await cache.markUsed("http://localhost:3000/spike/demo", true);
    await cache.fetchPullHead("http://localhost:3000/spike/demo", 1);

    await cache.release("http://localhost:3000/spike/demo");

    const bare = new DataPaths(dataDir).repoDir("http://localhost:3000/spike/demo");
    assert.strictEqual(await new NodeFileSystem().exists(bare), true);
  });

  it("counts a repository with a record as cached", async function () {
    const { cache } = await setUp();

    await cache.markUsed("http://localhost:3000/spike/demo", false);

    assert.strictEqual(await cache.isCached("http://localhost:3000/spike/demo"), true);
  });

  it("counts a repository with a clone but no record as cached", async function () {
    const { cache } = await setUp();

    await cache.fetchPullHead("http://localhost:3000/spike/demo", 1);

    assert.strictEqual(await cache.isCached("http://localhost:3000/spike/demo"), true);
  });

  it("counts a repository it never saw as not cached", async function () {
    const { cache } = await setUp();

    assert.strictEqual(await cache.isCached("http://localhost:3000/spike/demo"), false);
  });

  it("fetches again after the clone was deleted", async function () {
    const { cache, sha } = await setUp();
    await cache.fetchPullHead("http://localhost:3000/spike/demo", 1);
    await cache.remove("http://localhost:3000/spike/demo");

    const fetched = await cache.fetchPullHead("http://localhost:3000/spike/demo", 1);

    assert.strictEqual(fetched, sha);
  });

  it("fetches the PR head while borrowing from a local clone", async function () {
    const { cache, sha, origin } = await setUp();
    const local = await createLocalClone(origin);

    const fetched = await cache.fetchPullHead("http://localhost:3000/spike/demo", 1, local);

    assert.strictEqual(fetched, sha);
  });

  it("still has every object after the borrowed-from clone is deleted", async function () {
    const { cache, dataDir, origin } = await setUp();
    const local = await createLocalClone(origin);
    await cache.fetchPullHead("http://localhost:3000/spike/demo", 1, local);

    await rm(local, { recursive: true, force: true });

    const bare = new DataPaths(dataDir).repoDir("http://localhost:3000/spike/demo");
    await assert.doesNotReject(git.run(["-C", bare, "fsck", "--full", "--no-progress"]));
  });

  it("falls back to fetching from Forgejo when the local clone is gone", async function () {
    const { cache, sha } = await setUp();
    const missing = join(await temp.run(), "gone");

    const fetched = await cache.fetchPullHead("http://localhost:3000/spike/demo", 1, missing);

    assert.strictEqual(fetched, sha);
  });

  it("fetches shallow again after borrowing failed", async function () {
    const { cache, dataDir } = await setUp();
    const missing = join(await temp.run(), "gone");

    await cache.fetchPullHead("http://localhost:3000/spike/demo", 1, missing);

    const bare = new DataPaths(dataDir).repoDir("http://localhost:3000/spike/demo");
    assert.strictEqual(await git.run(["-C", bare, "rev-parse", "--is-shallow-repository"]), "true");
  });

  describe("fetchCommit", function () {
    it("fetches a commit by its sha and returns it", async function () {
      const { cache, sha } = await setUp();

      const fetched = await cache.fetchCommit("http://localhost:3000/spike/demo", sha);

      assert.strictEqual(fetched, sha);
    });

    it("fetches a commit no branch or tag names", async function () {
      const { cache, origin } = await setUp();
      const unnamed = await new CreateOriginRepo().addUnnamedCommit(origin);

      const fetched = await cache.fetchCommit("http://localhost:3000/spike/demo", unnamed);

      assert.strictEqual(fetched, unnamed);
    });

    it("fetches only that commit without a local clone", async function () {
      const { cache, sha, dataDir } = await setUp();

      await cache.fetchCommit("http://localhost:3000/spike/demo", sha);

      const bare = new DataPaths(dataDir).repoDir("http://localhost:3000/spike/demo");
      assert.strictEqual(await git.run(["-C", bare, "rev-parse", "--is-shallow-repository"]), "true");
    });

    it("keeps the commit in its own ref", async function () {
      const { cache, sha, dataDir } = await setUp();

      await cache.fetchCommit("http://localhost:3000/spike/demo", sha);

      const bare = new DataPaths(dataDir).repoDir("http://localhost:3000/spike/demo");
      assert.strictEqual(await git.run(["-C", bare, "rev-parse", `refs/forgejo-ask/commit/${sha}`]), sha);
    });

    it("rejects a sha Forgejo doesn't have", async function () {
      const { cache } = await setUp();

      await assert.rejects(cache.fetchCommit("http://localhost:3000/spike/demo", "f".repeat(40)), /git fetch failed/);
    });

    it("fetches a commit while borrowing from a local clone", async function () {
      const { cache, sha, origin } = await setUp();
      const local = await createLocalClone(origin);

      const fetched = await cache.fetchCommit("http://localhost:3000/spike/demo", sha, local);

      assert.strictEqual(fetched, sha);
    });

    it("keeps a PR head fetched into the same clone", async function () {
      const { cache, sha, origin, dataDir } = await setUp();
      const unnamed = await new CreateOriginRepo().addUnnamedCommit(origin);
      await cache.fetchPullHead("http://localhost:3000/spike/demo", 1);

      await cache.fetchCommit("http://localhost:3000/spike/demo", unnamed);

      const bare = new DataPaths(dataDir).repoDir("http://localhost:3000/spike/demo");
      assert.strictEqual(await git.run(["-C", bare, "rev-parse", "refs/forgejo-ask/pull/1"]), sha);
    });
  });

  it("keeps the same repository name of two instances apart", async function () {
    const origin = await temp.run();
    const otherOrigin = await temp.run();
    const dataDir = await temp.run();
    await new CreateOriginRepo().run(origin);
    const otherSha = await new CreateOriginRepo().run(otherOrigin, "export const other = 1;\n");
    const codeberg = { origin: "https://codeberg.org", url: `file://${otherOrigin}` };
    const cache = new CreateRepoCache().run(dataDir, origin, undefined, undefined, [codeberg]);
    await cache.fetchPullHead("http://localhost:3000/spike/demo", 1);

    const fetched = await cache.fetchPullHead("https://codeberg.org/spike/demo", 1);

    assert.strictEqual(fetched, otherSha);
  });
});
