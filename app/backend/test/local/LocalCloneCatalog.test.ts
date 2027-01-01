import assert from "node:assert";
import { join } from "node:path";
import { afterEach, describe, it } from "node:test";
import Clock from "@forgejo-ask/shared/test/Clock";
import NodeFileSystem from "../../src/files/NodeFileSystem";
import GitRunner from "../../src/git/GitRunner";
import GitRemoteReader from "../../src/local/GitRemoteReader";
import LocalCloneCatalog from "../../src/local/LocalCloneCatalog";
import LocalRepoScanner from "../../src/local/LocalRepoScanner";
import CreateTempDir from "../files/CreateTempDir";
import CreateRepoWithRemotes from "./CreateRepoWithRemotes";

describe("LocalCloneCatalog", function () {
  const temp = new CreateTempDir();
  const createRepo = new CreateRepoWithRemotes();

  afterEach(async function () {
    await temp.remove();
  });

  async function setUp(): Promise<{ catalog: LocalCloneCatalog; clock: Clock; root: string }> {
    const root = await temp.run();
    await createRepo.run(join(root, "first"), { origin: "http://localhost:3000/spike/demo.git" });
    const clock = new Clock(new Date("2026-12-19T10:00:00Z"));
    const scanner = new LocalRepoScanner(new NodeFileSystem(), [root]);
    const catalog = new LocalCloneCatalog(scanner, new GitRemoteReader(new GitRunner(process.env)), clock);
    return { catalog, clock, root };
  }

  it("lists the clones with their remotes", async function () {
    const { catalog } = await setUp();

    const [clone] = await catalog.current();

    if (clone === undefined) {
      assert.fail("the clone should be listed");
    }
    assert.deepStrictEqual([clone.label, clone.remoteUrls], ["first", ["http://localhost:3000/spike/demo.git"]]);
  });

  it("keeps a scan for less than a minute", async function () {
    const { catalog, clock, root } = await setUp();
    await catalog.current();
    await createRepo.run(join(root, "second"));
    clock.advance(LocalCloneCatalog.MAX_AGE_MS - 1);

    const clones = await catalog.current();

    assert.strictEqual(clones.length, 1);
  });

  it("scans again after a minute", async function () {
    const { catalog, clock, root } = await setUp();
    await catalog.current();
    await createRepo.run(join(root, "second"));
    clock.advance(LocalCloneCatalog.MAX_AGE_MS);

    const clones = await catalog.current();

    assert.strictEqual(clones.length, 2);
  });

  it("scans again when asked for a fresh list", async function () {
    const { catalog, root } = await setUp();
    await catalog.current();
    await createRepo.run(join(root, "second"));

    const clones = await catalog.fresh();

    assert.strictEqual(clones.length, 2);
  });

  it("keeps a fresh list for the next minute", async function () {
    const { catalog, root } = await setUp();
    await catalog.current();
    await createRepo.run(join(root, "second"));
    await catalog.fresh();

    const clones = await catalog.current();

    assert.strictEqual(clones.length, 2);
  });
});
