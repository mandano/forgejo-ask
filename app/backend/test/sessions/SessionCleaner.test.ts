import assert from "node:assert";
import { afterEach, describe, it } from "node:test";
import NodeFileSystem from "../../src/files/NodeFileSystem";
import type RetiredSessionRecordDto from "../../src/sessions/RetiredSessionRecordDto";
import TranscriptStore from "../agent/TranscriptStore";
import CreateAskRequest from "../ask/CreateAskRequest";
import CreateTempDir from "../files/CreateTempDir";
import CreateSessionWorld from "./CreateSessionWorld";
import type { SessionWorld } from "./CreateSessionWorld";

describe("SessionCleaner", function () {
  const temp = new CreateTempDir();
  const createRequest = new CreateAskRequest();
  const files = new NodeFileSystem();
  const retired: RetiredSessionRecordDto = { sessionId: "55555555-5555-4555-8555-555555555555", mode: "working-copy", repo: "http://localhost:3000/spike/demo", target: { kind: "pr", pr: 1 } };

  afterEach(async function () {
    await temp.remove();
  });

  async function createWorld(transcripts = new TranscriptStore()): Promise<SessionWorld> {
    const origin = await temp.run();
    const data = await temp.run();
    return new CreateSessionWorld().run(origin, data, transcripts);
  }

  it("deletes the transcript", async function () {
    const world = await createWorld();
    const session = await world.planner.prepare(createRequest.run());
    world.transcripts.ids.add(session.sessionId);

    await world.cleaner.clean(session.sessionId);

    assert.strictEqual(world.transcripts.ids.size, 0);
  });

  it("deletes the session record", async function () {
    const world = await createWorld();
    const session = await world.planner.prepare(createRequest.run());

    await world.cleaner.clean(session.sessionId);

    assert.strictEqual(await world.registry.find(session.sessionId), undefined);
  });

  it("removes the worktree of the last session", async function () {
    const world = await createWorld();
    const session = await world.planner.prepare(createRequest.run());

    await world.cleaner.clean(session.sessionId);

    assert.strictEqual(await world.worktrees.exists(session.cwd), false);
  });

  it("keeps a worktree another session still reads", async function () {
    const world = await createWorld();
    const first = await world.planner.prepare(createRequest.run());
    await world.planner.prepare(createRequest.run());

    await world.cleaner.clean(first.sessionId);

    assert.strictEqual(await world.worktrees.exists(first.cwd), true);
  });

  it("deletes the bare clone with the repository's last session", async function () {
    const world = await createWorld();
    const session = await world.planner.prepare(createRequest.run());

    await world.cleaner.clean(session.sessionId);

    const bare = world.paths.repoDir("http://localhost:3000/spike/demo");
    assert.strictEqual(await files.exists(bare), false);
  });

  it("keeps the bare clone while another session reads the repository", async function () {
    const world = await createWorld();
    const first = await world.planner.prepare(createRequest.run());
    await world.planner.prepare(createRequest.run());

    await world.cleaner.clean(first.sessionId);

    const bare = world.paths.repoDir("http://localhost:3000/spike/demo");
    assert.strictEqual(await files.exists(bare), true);
  });

  it("keeps the bare clone of a kept repository after its last session", async function () {
    const world = await createWorld();
    const session = await world.planner.prepare(createRequest.run({ keepRepoCache: true }));

    await world.cleaner.clean(session.sessionId);

    const bare = world.paths.repoDir("http://localhost:3000/spike/demo");
    assert.strictEqual(await files.exists(bare), true);
  });

  it("still removes the worktree of a kept repository's last session", async function () {
    const world = await createWorld();
    const session = await world.planner.prepare(createRequest.run({ keepRepoCache: true }));

    await world.cleaner.clean(session.sessionId);

    assert.strictEqual(await world.worktrees.exists(session.cwd), false);
  });

  it("starts the expiry of a kept clone when its last session is resolved", async function () {
    const world = await createWorld();
    const session = await world.planner.prepare(createRequest.run({ keepRepoCache: true }));
    world.clock.advance(60_000);

    await world.cleaner.clean(session.sessionId);

    const record = await world.repoIndex.find("http://localhost:3000/spike/demo");
    if (record === undefined) {
      assert.fail("record should not be undefined");
    }
    assert.strictEqual(record.lastUsedAt, world.clock.now().toISOString());
  });

  it("deletes the bare clone when the latest new session didn't keep it", async function () {
    const world = await createWorld();
    const first = await world.planner.prepare(createRequest.run({ keepRepoCache: true }));
    const second = await world.planner.prepare(createRequest.run());

    await world.cleaner.clean(first.sessionId);
    await world.cleaner.clean(second.sessionId);

    const bare = world.paths.repoDir("http://localhost:3000/spike/demo");
    assert.strictEqual(await files.exists(bare), false);
  });

  it("deletes the record of a session of the removed working-copy mode", async function () {
    const world = await createWorld();
    await world.registry.save(retired);

    await world.cleaner.clean(retired.sessionId);

    assert.strictEqual(await world.registry.find(retired.sessionId), undefined);
  });

  it("deletes the transcript of a session of the removed working-copy mode", async function () {
    const world = await createWorld();
    await world.registry.save(retired);
    world.transcripts.ids.add(retired.sessionId);

    await world.cleaner.clean(retired.sessionId);

    assert.strictEqual(world.transcripts.ids.size, 0);
  });

  it("keeps the bare clone of a checkout session when a session of the removed working-copy mode is resolved", async function () {
    const world = await createWorld();
    await world.planner.prepare(createRequest.run());
    await world.registry.save(retired);

    await world.cleaner.clean(retired.sessionId);

    const bare = world.paths.repoDir("http://localhost:3000/spike/demo");
    assert.strictEqual(await files.exists(bare), true);
  });

  it("accepts an unknown session", async function () {
    const world = await createWorld();
    world.transcripts.ids.add("33333333-3333-4333-8333-333333333333");

    await world.cleaner.clean("44444444-4444-4444-8444-444444444444");

    assert.strictEqual(world.transcripts.ids.size, 1);
  });

  it("keeps the record when the transcript can't be deleted, so a retry can finish", async function () {
    const world = await createWorld(new TranscriptStore(new Error("disk")));
    const session = await world.planner.prepare(createRequest.run());

    await assert.rejects(world.cleaner.clean(session.sessionId), /disk/);

    assert.notStrictEqual(await world.registry.find(session.sessionId), undefined);
  });
});
