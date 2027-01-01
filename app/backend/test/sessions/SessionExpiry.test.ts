import assert from "node:assert";
import { afterEach, describe, it } from "node:test";
import Clock from "@forgejo-ask/shared/test/Clock";
import DataPaths from "../../src/files/DataPaths";
import NodeFileSystem from "../../src/files/NodeFileSystem";
import SessionExpiry from "../../src/sessions/SessionExpiry";
import CreateTempDir from "../files/CreateTempDir";
import CreateSessionRecord from "./CreateSessionRecord";
import CreateSessionRegistry from "./CreateSessionRegistry";
import SessionCleaner from "./SessionCleaner";

describe("SessionExpiry", function () {
  const DAY_MS = 24 * 60 * 60 * 1000;
  const DAYS = 30;
  const temp = new CreateTempDir();
  const createRecord = new CreateSessionRecord();
  const sessionId = CreateSessionRecord.SESSION_ID;

  afterEach(async function () {
    await temp.remove();
  });

  it("deletes a session unused for the allowed days", async function () {
    const clock = new Clock(CreateSessionRegistry.START);
    const registry = new CreateSessionRegistry().run(await temp.run(), clock);
    const cleaner = new SessionCleaner();
    await registry.save(createRecord.run());
    clock.advance(DAYS * DAY_MS);

    await new SessionExpiry(registry, cleaner, clock, DAYS).sweep();

    assert.deepStrictEqual(cleaner.cleaned, [sessionId]);
  });

  it("counts the sessions it deleted", async function () {
    const clock = new Clock(CreateSessionRegistry.START);
    const registry = new CreateSessionRegistry().run(await temp.run(), clock);
    await registry.save(createRecord.run());
    clock.advance(DAYS * DAY_MS);

    const deleted = await new SessionExpiry(registry, new SessionCleaner(), clock, DAYS).sweep();

    assert.strictEqual(deleted, 1);
  });

  it("keeps a session used within the allowed days", async function () {
    const clock = new Clock(CreateSessionRegistry.START);
    const registry = new CreateSessionRegistry().run(await temp.run(), clock);
    const cleaner = new SessionCleaner();
    await registry.save(createRecord.run());
    clock.advance(DAYS * DAY_MS - 1);

    await new SessionExpiry(registry, cleaner, clock, DAYS).sweep();

    assert.deepStrictEqual(cleaner.cleaned, []);
  });

  it("counts from the last follow-up, not from the first question", async function () {
    const clock = new Clock(CreateSessionRegistry.START);
    const registry = new CreateSessionRegistry().run(await temp.run(), clock);
    const cleaner = new SessionCleaner();
    const record = createRecord.run();
    await registry.save(record);
    clock.advance(20 * DAY_MS);
    await registry.touch(record);
    clock.advance(20 * DAY_MS);

    await new SessionExpiry(registry, cleaner, clock, DAYS).sweep();

    assert.deepStrictEqual(cleaner.cleaned, []);
  });

  it("deletes a working-copy session too", async function () {
    const clock = new Clock(CreateSessionRegistry.START);
    const registry = new CreateSessionRegistry().run(await temp.run(), clock);
    const cleaner = new SessionCleaner();
    await registry.save({ sessionId, mode: "working-copy", repo: "http://localhost:3000/spike/demo", target: { kind: "pr", pr: 1 }, folder: "/home/u/demo" });
    clock.advance(DAYS * DAY_MS);

    await new SessionExpiry(registry, cleaner, clock, DAYS).sweep();

    assert.deepStrictEqual(cleaner.cleaned, [sessionId]);
  });

  it("stamps a record from before sessions expired instead of deleting it", async function () {
    const dataDir = await temp.run();
    const clock = new Clock(CreateSessionRegistry.START);
    const registry = new CreateSessionRegistry().run(dataDir, clock);
    const cleaner = new SessionCleaner();
    const legacy = JSON.stringify(createRecord.run());
    await new NodeFileSystem().writeText(new DataPaths(dataDir).sessionFile(sessionId), legacy);
    clock.advance(400 * DAY_MS);

    await new SessionExpiry(registry, cleaner, clock, DAYS).sweep();

    const found = await registry.find(sessionId);
    if (found === undefined) {
      assert.fail("the legacy record should be kept");
    }

    assert.deepStrictEqual([cleaner.cleaned, found.lastUsedAt], [[], clock.now().toISOString()]);
  });

  it("deletes a record from before sessions expired the allowed days after stamping it", async function () {
    const dataDir = await temp.run();
    const clock = new Clock(CreateSessionRegistry.START);
    const registry = new CreateSessionRegistry().run(dataDir, clock);
    const cleaner = new SessionCleaner();
    const legacy = JSON.stringify(createRecord.run());
    await new NodeFileSystem().writeText(new DataPaths(dataDir).sessionFile(sessionId), legacy);
    const expiry = new SessionExpiry(registry, cleaner, clock, DAYS);
    await expiry.sweep();
    clock.advance(DAYS * DAY_MS);

    await expiry.sweep();

    assert.deepStrictEqual(cleaner.cleaned, [sessionId]);
  });

  it("treats a last use that isn't a date like a missing one", async function () {
    const dataDir = await temp.run();
    const clock = new Clock(CreateSessionRegistry.START);
    const registry = new CreateSessionRegistry().run(dataDir, clock);
    const cleaner = new SessionCleaner();
    const broken = JSON.stringify(createRecord.run({ lastUsedAt: "yesterday" }));
    await new NodeFileSystem().writeText(new DataPaths(dataDir).sessionFile(sessionId), broken);

    await new SessionExpiry(registry, cleaner, clock, DAYS).sweep();

    const found = await registry.find(sessionId);
    if (found === undefined) {
      assert.fail("the record should be kept");
    }

    assert.strictEqual(found.lastUsedAt, CreateSessionRegistry.START.toISOString());
  });

  it("deletes nothing in an empty data folder", async function () {
    const clock = new Clock(CreateSessionRegistry.START);
    const registry = new CreateSessionRegistry().run(await temp.run(), clock);

    const deleted = await new SessionExpiry(registry, new SessionCleaner(), clock, DAYS).sweep();

    assert.strictEqual(deleted, 0);
  });
});
