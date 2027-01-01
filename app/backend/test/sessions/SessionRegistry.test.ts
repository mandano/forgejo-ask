import assert from "node:assert";
import { afterEach, describe, it } from "node:test";
import Clock from "@forgejo-ask/shared/test/Clock";
import type SessionRegistry from "../../src/sessions/SessionRegistry";
import CreateTempDir from "../files/CreateTempDir";
import CreateSessionRecord from "./CreateSessionRecord";
import CreateSessionRegistry from "./CreateSessionRegistry";

describe("SessionRegistry", function () {
  const temp = new CreateTempDir();
  const createRecord = new CreateSessionRecord();
  const start = CreateSessionRegistry.START.toISOString();

  afterEach(async function () {
    await temp.remove();
  });

  async function createRegistry(clock = new Clock(CreateSessionRegistry.START)): Promise<SessionRegistry> {
    const dataDir = await temp.run();
    return new CreateSessionRegistry().run(dataDir, clock);
  }

  it("finds a saved record", async function () {
    const registry = await createRegistry();
    const record = createRecord.run();
    await registry.save(record);

    const found = await registry.find(record.sessionId);

    assert.deepStrictEqual(found, { ...record, lastUsedAt: start });
  });

  it("stamps a saved record with the time it was saved", async function () {
    const registry = await createRegistry();
    const record = createRecord.run();

    await registry.save(record);

    const found = await registry.find(record.sessionId);
    if (found === undefined) {
      assert.fail("the record should have been saved");
    }

    assert.strictEqual(found.lastUsedAt, start);
  });

  it("stamps a touched record with the time of the touch", async function () {
    const clock = new Clock(CreateSessionRegistry.START);
    const registry = await createRegistry(clock);
    const record = createRecord.run();
    await registry.save(record);
    clock.advance(60_000);

    await registry.touch(record);

    const found = await registry.find(record.sessionId);
    if (found === undefined) {
      assert.fail("the record should still be there");
    }

    assert.strictEqual(found.lastUsedAt, "2026-12-20T10:01:00.000Z");
  });

  it("lists every saved record", async function () {
    const registry = await createRegistry();
    await registry.save(createRecord.run({ sessionId: "11111111-1111-4111-8111-111111111111" }));
    await registry.save(createRecord.run({ sessionId: "22222222-2222-4222-8222-222222222222" }));

    const records = await registry.all();

    const ids = records.map((record) => record.sessionId).sort();
    assert.deepStrictEqual(ids, ["11111111-1111-4111-8111-111111111111", "22222222-2222-4222-8222-222222222222"]);
  });

  it("finds nothing for an unknown session", async function () {
    const registry = await createRegistry();

    assert.strictEqual(await registry.find(CreateSessionRecord.SESSION_ID), undefined);
  });

  it("forgets a removed record", async function () {
    const registry = await createRegistry();
    const record = createRecord.run();
    await registry.save(record);

    await registry.remove(record.sessionId);

    assert.strictEqual(await registry.find(record.sessionId), undefined);
  });

  it("sees a worktree in use by a saved session", async function () {
    const registry = await createRegistry();
    await registry.save(createRecord.run({ worktree: "/w/1" }));

    assert.strictEqual(await registry.isWorktreeInUse("/w/1"), true);
  });

  it("sees a worktree as free once its last session is removed", async function () {
    const registry = await createRegistry();
    const record = createRecord.run({ worktree: "/w/1" });
    await registry.save(record);
    await registry.remove(record.sessionId);

    assert.strictEqual(await registry.isWorktreeInUse("/w/1"), false);
  });

  it("doesn't count other worktrees", async function () {
    const registry = await createRegistry();
    await registry.save(createRecord.run({ worktree: "/w/2" }));

    assert.strictEqual(await registry.isWorktreeInUse("/w/1"), false);
  });

  it("sees a repository in use by a saved session", async function () {
    const registry = await createRegistry();
    await registry.save(createRecord.run({ repo: "http://localhost:3000/spike/demo" }));

    assert.strictEqual(await registry.isRepoInUse("http://localhost:3000/spike/demo"), true);
  });

  it("doesn't count a working-copy session as using the repository's bare clone", async function () {
    const registry = await createRegistry();
    await registry.save({ sessionId: CreateSessionRecord.SESSION_ID, mode: "working-copy", repo: "http://localhost:3000/spike/demo", target: { kind: "pr", pr: 1 }, folder: "/w/1" });

    assert.strictEqual(await registry.isRepoInUse("http://localhost:3000/spike/demo"), false);
  });

  it("doesn't count a working-copy folder as a worktree in use", async function () {
    const registry = await createRegistry();
    await registry.save({ sessionId: CreateSessionRecord.SESSION_ID, mode: "working-copy", repo: "http://localhost:3000/spike/demo", target: { kind: "pr", pr: 1 }, folder: "/w/1" });

    assert.strictEqual(await registry.isWorktreeInUse("/w/1"), false);
  });

  it("doesn't count other repositories", async function () {
    const registry = await createRegistry();
    await registry.save(createRecord.run({ repo: "spike/other" }));

    assert.strictEqual(await registry.isRepoInUse("http://localhost:3000/spike/demo"), false);
  });
});
