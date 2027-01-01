import assert from "node:assert";
import { describe, it } from "node:test";
import AskModeGuard from "@forgejo-ask/shared/AskModeGuard";
import RefKindGuard from "@forgejo-ask/shared/RefKindGuard";
import SessionRecordGuard from "../../src/sessions/SessionRecordGuard";
import SessionTargetGuard from "../../src/sessions/SessionTargetGuard";
import CreateSessionRecord from "./CreateSessionRecord";
import CreateForgejoInstances from "../forgejo/CreateForgejoInstances";

describe("SessionRecordGuard", function () {
  const guard = new SessionRecordGuard(new AskModeGuard(), new SessionTargetGuard(new RefKindGuard()), new CreateForgejoInstances().run());

  it("accepts a complete record", function () {
    const record = new CreateSessionRecord().run();

    assert.deepStrictEqual(guard.check({ ...record, extra: 1 }), record);
  });

  it("reads an old record, with only a PR number, as a PR record", function () {
    const checked = guard.check(new CreateSessionRecord().legacy({ pr: 3 }));

    if (checked === undefined) {
      assert.fail("record should be accepted");
    }
    assert.deepStrictEqual(checked.target, { kind: "pr", pr: 3 });
  });

  it("rejects a record without a target", function () {
    assert.strictEqual(guard.check(new CreateSessionRecord().legacy({ pr: undefined })), undefined);
  });

  it("keeps a commit target", function () {
    const record = new CreateSessionRecord().run({ target: { kind: "commit", sha: "c".repeat(40) } });

    assert.deepStrictEqual(guard.check(record), record);
  });

  it("rejects a record without worktree", function () {
    const record: Partial<ReturnType<CreateSessionRecord["run"]>> = new CreateSessionRecord().run();
    delete record.worktree;

    assert.strictEqual(guard.check(record), undefined);
  });

  it("rejects a text pr number", function () {
    assert.strictEqual(guard.check(new CreateSessionRecord().legacy({ pr: "1" })), undefined);
  });

  it("rejects null", function () {
    assert.strictEqual(guard.check(null), undefined);
  });

  it("treats a record without mode as a checkout session", function () {
    const record: Partial<ReturnType<CreateSessionRecord["run"]>> = new CreateSessionRecord().run();
    delete record.mode;

    const checked = guard.check(record);

    if (checked === undefined) {
      assert.fail("record should be accepted");
    }
    assert.strictEqual(checked.mode, "checkout");
  });

  it("rejects an unknown mode", function () {
    const record = new CreateSessionRecord().run();

    assert.strictEqual(guard.check({ ...record, mode: "agent" }), undefined);
  });

  it("rejects a diff mode record, since that mode keeps none", function () {
    const record = new CreateSessionRecord().run();

    assert.strictEqual(guard.check({ ...record, mode: "diff" }), undefined);
  });

  it("accepts a working-copy record", function () {
    const record = { sessionId: CreateSessionRecord.SESSION_ID, mode: "working-copy", repo: "http://localhost:3000/spike/demo", target: { kind: "pr", pr: 1 }, folder: "/home/u/demo" };

    assert.deepStrictEqual(guard.check({ ...record, extra: 1 }), record);
  });

  it("rejects a working-copy record without folder", function () {
    const record = { sessionId: CreateSessionRecord.SESSION_ID, mode: "working-copy", repo: "http://localhost:3000/spike/demo", pr: 1 };

    assert.strictEqual(guard.check(record), undefined);
  });

  it("keeps the model of a checkout record", function () {
    const record = new CreateSessionRecord().run({ model: "opus" });

    assert.deepStrictEqual(guard.check(record), record);
  });

  it("keeps the model of a working-copy record", function () {
    const record = { sessionId: CreateSessionRecord.SESSION_ID, mode: "working-copy", repo: "http://localhost:3000/spike/demo", target: { kind: "pr", pr: 1 }, folder: "/home/u/demo", model: "opus" };

    assert.deepStrictEqual(guard.check(record), record);
  });

  it("reads a record without model as one without, so the default model applies", function () {
    const record = new CreateSessionRecord().run();

    const checked = guard.check(record);

    if (checked === undefined) {
      assert.fail("record should be accepted");
    }
    assert.strictEqual(checked.model, undefined);
  });

  it("drops a model that isn't a string, keeping the record", function () {
    const record = new CreateSessionRecord().run();

    assert.deepStrictEqual(guard.check({ ...record, model: 7 }), record);
  });

  it("doesn't read a working-copy record's worktree as its folder", function () {
    const record = { sessionId: CreateSessionRecord.SESSION_ID, mode: "working-copy", repo: "http://localhost:3000/spike/demo", pr: 1, worktree: "/w" };

    assert.strictEqual(guard.check(record), undefined);
  });

  it("keeps the last use of a checkout record", function () {
    const record = new CreateSessionRecord().run({ lastUsedAt: "2026-12-20T10:00:00.000Z" });

    assert.deepStrictEqual(guard.check(record), record);
  });

  it("keeps the last use of a working-copy record", function () {
    const record = { sessionId: CreateSessionRecord.SESSION_ID, mode: "working-copy", repo: "http://localhost:3000/spike/demo", target: { kind: "pr", pr: 1 }, folder: "/home/u/demo", lastUsedAt: "2026-12-20T10:00:00.000Z" };

    assert.deepStrictEqual(guard.check(record), record);
  });

  it("drops a last use that isn't a string, keeping the record", function () {
    const record = new CreateSessionRecord().run();

    assert.deepStrictEqual(guard.check({ ...record, lastUsedAt: 1766224800000 }), record);
  });

  it("puts a record from before several instances on the first one", function () {
    const record = guard.check({ sessionId: "s1", mode: "working-copy", repo: "spike/demo", target: { kind: "pr", pr: 1 }, folder: "/home/me/demo" });

    if (record === undefined) {
      assert.fail("the record should be readable");
    }
    assert.strictEqual(record.repo, "http://localhost:3000/spike/demo");
  });
});
