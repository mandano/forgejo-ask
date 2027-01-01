import assert from "node:assert";
import { join } from "node:path";
import { afterEach, describe, it } from "node:test";
import NodeFileSystem from "../../src/files/NodeFileSystem";
import BorrowedFetch from "../../src/git/BorrowedFetch";
import GitRunner from "../../src/git/GitRunner";
import CreateTempDir from "../files/CreateTempDir";
import Logger from "../logging/Logger";
import CreateLocalClone from "./CreateLocalClone";
import CreateOriginRepo from "./CreateOriginRepo";
import CreateRepoSnapshot from "./CreateRepoSnapshot";

describe("BorrowedFetch", function () {
  const temp = new CreateTempDir();
  const git = new GitRunner(process.env);
  const files = new NodeFileSystem();
  const refspec = "+refs/pull/1/head:refs/forgejo-ask/pull/1";

  afterEach(async function () {
    await temp.remove();
  });

  type World = { borrowed: BorrowedFetch; logger: Logger; bare: string; local: string; sha: string };

  async function setUp(): Promise<World> {
    const origin = await temp.run();
    const sha = await new CreateOriginRepo().run(origin);
    const local = join(await temp.run(), "demo");
    await new CreateLocalClone().run(origin, local);
    const bare = join(await temp.run(), "cache.git");
    await git.run(["init", "--quiet", "--bare", bare]);
    await git.run(["-C", bare, "remote", "add", "origin", `file://${origin}/spike/demo.git`]);
    const logger = new Logger();
    return { borrowed: new BorrowedFetch(git, files, logger), logger, bare, local, sha };
  }

  it("resolves true when it fetched", async function () {
    const { borrowed, bare, local } = await setUp();

    const fetched = await borrowed.run(bare, local, refspec, {});

    assert.strictEqual(fetched, true);
  });

  it("fetches the ref", async function () {
    const { borrowed, bare, local, sha } = await setUp();

    await borrowed.run(bare, local, refspec, {});

    assert.strictEqual(await git.run(["-C", bare, "rev-parse", "refs/forgejo-ask/pull/1"]), sha);
  });

  it("keeps the borrowed objects in the cache's own pack", async function () {
    const { borrowed, bare, local } = await setUp();

    await borrowed.run(bare, local, refspec, {});

    const objects = await git.run(["-C", bare, "count-objects", "-v"]);
    assert.match(objects, /^in-pack: [1-9]/m);
  });

  it("leaves no alternates file in the cache", async function () {
    const { borrowed, bare, local } = await setUp();

    await borrowed.run(bare, local, refspec, {});

    assert.strictEqual(await files.exists(join(bare, "objects", "info", "alternates")), false);
  });

  it("doesn't change the local clone", async function () {
    const { borrowed, bare, local } = await setUp();
    const snapshot = new CreateRepoSnapshot();
    const before = await snapshot.run(local);

    await borrowed.run(bare, local, refspec, {});

    assert.strictEqual(await snapshot.run(local), before);
  });

  it("resolves false when the folder is no repository", async function () {
    const { borrowed, bare } = await setUp();
    const folder = await temp.run();

    const fetched = await borrowed.run(bare, folder, refspec, {});

    assert.strictEqual(fetched, false);
  });

  it("deletes the cache when borrowing failed", async function () {
    const { borrowed, bare } = await setUp();
    const folder = await temp.run();

    await borrowed.run(bare, folder, refspec, {});

    assert.strictEqual(await files.exists(bare), false);
  });

  it("logs a failure without the local path", async function () {
    const { borrowed, bare, logger } = await setUp();
    const folder = await temp.run();

    await borrowed.run(bare, folder, refspec, {});

    assert.deepStrictEqual(logger.errors, ["borrowing from a local clone failed with git rev-parse failed; fetching from Forgejo instead"]);
  });
});
