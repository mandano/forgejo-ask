import assert from "node:assert";
import { afterEach, describe, it } from "node:test";
import RepoCacheExpiry from "../../src/cache/RepoCacheExpiry";
import NodeFileSystem from "../../src/files/NodeFileSystem";
import CreateAskRequest from "../ask/CreateAskRequest";
import CreateTempDir from "../files/CreateTempDir";
import CreateSessionWorld from "../sessions/CreateSessionWorld";
import type { SessionWorld } from "../sessions/CreateSessionWorld";

describe("RepoCacheExpiry", function () {
  const temp = new CreateTempDir();
  const createRequest = new CreateAskRequest();
  const files = new NodeFileSystem();
  const kept = { keepRepoCache: true };
  const day = 24 * 60 * 60 * 1000;
  const days = 14;

  afterEach(async function () {
    await temp.remove();
  });

  async function createWorld(): Promise<{ world: SessionWorld; expiry: RepoCacheExpiry }> {
    const world = await new CreateSessionWorld().run(await temp.run(), await temp.run());
    const expiry = new RepoCacheExpiry(world.registry, world.repos, world.repoIndex, world.lock, world.clock, days);
    return { world, expiry };
  }

  async function bareExists(world: SessionWorld): Promise<boolean> {
    const bare = world.paths.repoDir("http://localhost:3000/spike/demo");
    return files.exists(bare);
  }

  async function keepResolved(world: SessionWorld): Promise<void> {
    const session = await world.planner.prepare(createRequest.run(kept));
    await world.cleaner.clean(session.sessionId);
  }

  it("deletes a kept clone unused for the allowed days", async function () {
    const { world, expiry } = await createWorld();
    await keepResolved(world);
    world.clock.advance(days * day);

    await expiry.sweep();

    assert.strictEqual(await bareExists(world), false);
  });

  it("counts the clones it deleted", async function () {
    const { world, expiry } = await createWorld();
    await keepResolved(world);
    world.clock.advance(days * day);

    assert.strictEqual(await expiry.sweep(), 1);
  });

  it("keeps a kept clone used more recently", async function () {
    const { world, expiry } = await createWorld();
    await keepResolved(world);
    world.clock.advance(days * day - 1);

    await expiry.sweep();

    assert.strictEqual(await bareExists(world), true);
  });

  it("counts the days from the resolve, not from the first question", async function () {
    const { world, expiry } = await createWorld();
    const session = await world.planner.prepare(createRequest.run(kept));
    world.clock.advance(10 * day);
    await world.cleaner.clean(session.sessionId);
    world.clock.advance(10 * day);

    await expiry.sweep();

    assert.strictEqual(await bareExists(world), true);
  });

  it("keeps an expired clone an open session reads", async function () {
    const { world, expiry } = await createWorld();
    await world.planner.prepare(createRequest.run(kept));
    world.clock.advance(30 * day);

    await expiry.sweep();

    assert.strictEqual(await bareExists(world), true);
  });

  it("deletes a clone a failed fetch left behind", async function () {
    const { world, expiry } = await createWorld();
    await assert.rejects(world.planner.prepare(createRequest.run({ target: createRequest.prTarget(2) })), /git fetch failed/);

    await expiry.sweep();

    assert.strictEqual(await world.repos.isCached("http://localhost:3000/spike/demo"), false);
  });

  it("deletes a kept clone whose time can't be read", async function () {
    const { world, expiry } = await createWorld();
    await world.repoIndex.save({ repo: "http://localhost:3000/spike/demo", keep: true, lastUsedAt: "yesterday-ish" });

    await expiry.sweep();

    assert.strictEqual(await world.repos.isCached("http://localhost:3000/spike/demo"), false);
  });

  it("deletes a kept clone from before several instances", async function () {
    const { world, expiry } = await createWorld();
    await world.repoIndex.markUsed("spike/demo", true);

    await expiry.sweep();

    assert.strictEqual(await world.repos.isCached("spike/demo"), false);
  });
});
