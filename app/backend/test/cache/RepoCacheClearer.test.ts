import assert from "node:assert";
import { afterEach, describe, it } from "node:test";
import RepoCacheClearer from "../../src/cache/RepoCacheClearer";
import NodeFileSystem from "../../src/files/NodeFileSystem";
import CreateAskRequest from "../ask/CreateAskRequest";
import CreateTempDir from "../files/CreateTempDir";
import CreateSessionWorld from "../sessions/CreateSessionWorld";
import type { SessionWorld } from "../sessions/CreateSessionWorld";

describe("RepoCacheClearer", function () {
  const temp = new CreateTempDir();
  const createRequest = new CreateAskRequest();
  const files = new NodeFileSystem();
  const kept = { keepRepoCache: true };

  afterEach(async function () {
    await temp.remove();
  });

  async function createWorld(): Promise<{ world: SessionWorld; clearer: RepoCacheClearer }> {
    const world = await new CreateSessionWorld().run(await temp.run(), await temp.run());
    const clearer = new RepoCacheClearer(world.registry, world.repos, world.repoIndex, world.lock);
    return { world, clearer };
  }

  async function bareExists(world: SessionWorld): Promise<boolean> {
    const bare = world.paths.repoDir("http://localhost:3000/spike/demo");
    return files.exists(bare);
  }

  it("deletes a kept clone no session reads", async function () {
    const { world, clearer } = await createWorld();
    const session = await world.planner.prepare(createRequest.run(kept));
    await world.cleaner.clean(session.sessionId);

    await clearer.clear("http://localhost:3000/spike/demo");

    assert.strictEqual(await bareExists(world), false);
  });

  it("deletes the record of a cleared clone", async function () {
    const { world, clearer } = await createWorld();
    const session = await world.planner.prepare(createRequest.run(kept));
    await world.cleaner.clean(session.sessionId);

    await clearer.clear("http://localhost:3000/spike/demo");

    assert.strictEqual(await world.repoIndex.find("http://localhost:3000/spike/demo"), undefined);
  });

  it("counts a deleted clone", async function () {
    const { world, clearer } = await createWorld();
    const session = await world.planner.prepare(createRequest.run(kept));
    await world.cleaner.clean(session.sessionId);

    const result = await clearer.clear("http://localhost:3000/spike/demo");

    assert.deepStrictEqual(result, { deleted: 1, inUse: 0 });
  });

  it("keeps a clone an open session reads", async function () {
    const { world, clearer } = await createWorld();
    await world.planner.prepare(createRequest.run(kept));

    await clearer.clear("http://localhost:3000/spike/demo");

    assert.strictEqual(await bareExists(world), true);
  });

  it("counts a clone an open session reads as in use", async function () {
    const { world, clearer } = await createWorld();
    await world.planner.prepare(createRequest.run(kept));

    const result = await clearer.clear("http://localhost:3000/spike/demo");

    assert.deepStrictEqual(result, { deleted: 0, inUse: 1 });
  });

  it("stops keeping a clone in use, so resolving its last session deletes it", async function () {
    const { world, clearer } = await createWorld();
    const session = await world.planner.prepare(createRequest.run(kept));
    await clearer.clear("http://localhost:3000/spike/demo");

    await world.cleaner.clean(session.sessionId);

    assert.strictEqual(await bareExists(world), false);
  });

  it("counts nothing for a repository without a clone", async function () {
    const { clearer } = await createWorld();

    const result = await clearer.clear("http://localhost:3000/spike/demo");

    assert.deepStrictEqual(result, { deleted: 0, inUse: 0 });
  });

  it("clears every repository with a record", async function () {
    const { world, clearer } = await createWorld();
    const session = await world.planner.prepare(createRequest.run(kept));
    await world.cleaner.clean(session.sessionId);
    await world.repoIndex.markUsed("spike/other", true);

    const result = await clearer.clearAll();

    assert.deepStrictEqual(result, { deleted: 2, inUse: 0 });
  });

  it("leaves no record after clearing every repository", async function () {
    const { world, clearer } = await createWorld();
    await world.repoIndex.markUsed("spike/other", true);

    await clearer.clearAll();

    assert.deepStrictEqual(await world.repoIndex.all(), []);
  });

  it("skips a repository in use when clearing every repository", async function () {
    const { world, clearer } = await createWorld();
    await world.planner.prepare(createRequest.run(kept));
    await world.repoIndex.markUsed("spike/other", true);

    const result = await clearer.clearAll();

    assert.deepStrictEqual(result, { deleted: 1, inUse: 1 });
  });
});
