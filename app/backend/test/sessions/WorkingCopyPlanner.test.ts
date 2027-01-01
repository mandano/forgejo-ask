import assert from "node:assert";
import { afterEach, describe, it } from "node:test";
import SessionUnavailableError from "../../src/sessions/SessionUnavailableError";
import CreateAskRequest from "../ask/CreateAskRequest";
import CreateTempDir from "../files/CreateTempDir";
import LocalRepoFinder from "../local/LocalRepoFinder";
import CreateSessionRecord from "./CreateSessionRecord";
import CreateSessionWorld from "./CreateSessionWorld";
import type { SessionWorld } from "./CreateSessionWorld";

describe("WorkingCopyPlanner", function () {
  const temp = new CreateTempDir();
  const createRequest = new CreateAskRequest();
  const firstId = "11111111-1111-4111-8111-111111111111";
  const knownId = "33333333-3333-4333-8333-333333333333";
  const localRepoId = "0123456789abcdef0123456789abcdef";

  afterEach(async function () {
    await temp.remove();
  });

  type Setup = { world: SessionWorld; folder: string; finder: LocalRepoFinder };

  async function createWorld(offered = true): Promise<Setup> {
    const folder = await temp.run();
    const clones = offered ? [{ id: localRepoId, label: "demo", path: folder }] : [];
    const finder = new LocalRepoFinder(clones);
    const world = await new CreateSessionWorld().run(await temp.run(), await temp.run(), undefined, finder);
    return { world, folder, finder };
  }

  it("starts a new session in the chosen folder", async function () {
    const { world, folder } = await createWorld();

    const session = await world.workingCopy.prepare(createRequest.run({ localRepoId }));

    assert.deepStrictEqual(session, { sessionId: firstId, mode: "working-copy", cwd: folder, resume: false, isNew: true });
  });

  it("records the folder before the agent runs", async function () {
    const { world, folder } = await createWorld();

    await world.workingCopy.prepare(createRequest.run({ localRepoId }));

    const lastUsedAt = CreateSessionWorld.START.toISOString();
    assert.deepStrictEqual(await world.registry.find(firstId), { sessionId: firstId, mode: "working-copy", repo: "http://localhost:3000/spike/demo", target: { kind: "pr", pr: 1 }, folder, lastUsedAt });
  });

  it("records the model of a new session", async function () {
    const { world } = await createWorld();

    await world.workingCopy.prepare(createRequest.run({ localRepoId, model: "opus" }));

    const record = await world.registry.find(firstId);
    if (record === undefined) {
      assert.fail("the session should be recorded");
    }
    assert.strictEqual(record.model, "opus");
  });

  it("refuses a new session without a local working copy", async function () {
    const { world } = await createWorld();

    await assert.rejects(world.workingCopy.prepare(createRequest.run()), SessionUnavailableError);
  });

  it("refuses a local working copy id that doesn't resolve", async function () {
    const { world } = await createWorld(false);

    await assert.rejects(world.workingCopy.prepare(createRequest.run({ localRepoId })), /not found below the backend's local roots/);
  });

  it("resumes a follow-up whose transcript exists", async function () {
    const { world } = await createWorld();
    await world.workingCopy.prepare(createRequest.run({ localRepoId }));
    world.transcripts.ids.add(firstId);

    const session = await world.workingCopy.prepare(createRequest.run({ sessionId: firstId }));

    assert.deepStrictEqual([session.resume, session.isNew], [true, false]);
  });

  it("keeps the recorded folder on a follow-up without a local working copy id", async function () {
    const { world, folder } = await createWorld();
    await world.workingCopy.prepare(createRequest.run({ localRepoId }));

    const session = await world.workingCopy.prepare(createRequest.run({ sessionId: firstId }));

    assert.strictEqual(session.cwd, folder);
  });

  it("records when a follow-up was asked, so the session doesn't expire", async function () {
    const { world } = await createWorld();
    await world.workingCopy.prepare(createRequest.run({ localRepoId }));
    world.clock.advance(60_000);

    await world.workingCopy.prepare(createRequest.run({ sessionId: firstId }));

    const record = await world.registry.find(firstId);
    if (record === undefined) {
      assert.fail("the session should still be recorded");
    }

    assert.strictEqual(record.lastUsedAt, "2026-12-20T10:01:00.000Z");
  });

  it("refuses a follow-up whose folder is no longer a clone below the roots", async function () {
    const { world, folder } = await createWorld(false);
    await world.registry.save({ sessionId: knownId, mode: "working-copy", repo: "http://localhost:3000/spike/demo", target: { kind: "pr", pr: 1 }, folder });

    await assert.rejects(world.workingCopy.prepare(createRequest.run({ sessionId: knownId })), /no longer found/);
  });

  it("sets up a known session id again when the backend has no record of it", async function () {
    const { world } = await createWorld();

    const session = await world.workingCopy.prepare(createRequest.run({ sessionId: knownId, localRepoId }));

    assert.deepStrictEqual([session.sessionId, session.isNew], [knownId, false]);
  });

  it("starts over for a session of another PR", async function () {
    const { world, folder } = await createWorld();
    await world.registry.save({ sessionId: knownId, mode: "working-copy", repo: "http://localhost:3000/spike/demo", target: { kind: "pr", pr: 2 }, folder });

    await world.workingCopy.prepare(createRequest.run({ sessionId: knownId, localRepoId }));

    const record = await world.registry.find(knownId);
    const lastUsedAt = CreateSessionWorld.START.toISOString();
    assert.deepStrictEqual(record, { sessionId: knownId, mode: "working-copy", repo: "http://localhost:3000/spike/demo", target: { kind: "pr", pr: 1 }, folder, lastUsedAt });
  });

  it("refuses to take over a checkout session, so its worktree isn't left behind", async function () {
    const { world } = await createWorld();
    await world.registry.save(new CreateSessionRecord().run({ sessionId: knownId }));

    await assert.rejects(world.workingCopy.prepare(createRequest.run({ sessionId: knownId, localRepoId })), /another mode/);
  });
});
