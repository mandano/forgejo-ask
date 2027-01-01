import assert from "node:assert";
import { describe, it } from "node:test";
import WebStorage from "../storage/WebStorage";
import CreateThread from "./CreateThread";
import CreateThreadRepository from "./CreateThreadRepository";

describe("ThreadRepository", function () {
  const createRepository = new CreateThreadRepository();
  const createThread = new CreateThread();
  const target = { filePath: "src/Greeter.ts", line: { side: "right" as const, number: 3 } };

  it("opens a new empty thread", function () {
    const repository = createRepository.run();

    const thread = repository.open(target);

    assert.deepStrictEqual(thread, { ...target, turns: [], updatedAt: "2026-12-13T10:00:00.000Z" });
  });

  it("does not store a new thread on open", function () {
    const storage = new WebStorage();
    const repository = createRepository.run(storage);

    repository.open(target);

    assert.strictEqual(storage.length, 0);
  });

  it("stores under the documented key", function () {
    const storage = new WebStorage();
    const repository = createRepository.run(storage);

    repository.save(target, createThread.run());

    assert.strictEqual(storage.key(0), "forgejo-ask:spike/demo:1:src/Greeter.ts:right3");
  });

  it("names the key it stores a target under", function () {
    const repository = createRepository.run();

    assert.strictEqual(repository.keyOf(target), "forgejo-ask:spike/demo:1:src/Greeter.ts:right3");
  });

  it("reopens a saved thread", function () {
    const repository = createRepository.run();
    const thread = createThread.run();
    repository.save(target, thread);

    assert.deepStrictEqual(repository.open(target), thread);
  });

  it("knows which targets have a thread", function () {
    const repository = createRepository.run();
    repository.save(target, createThread.run());

    assert.deepStrictEqual([repository.hasThread(target), repository.hasThread({ filePath: "src/Greeter.ts" })], [true, false]);
  });

  it("removes a thread completely", function () {
    const storage = new WebStorage();
    const repository = createRepository.run(storage);
    repository.save(target, createThread.run());

    repository.remove(target);

    assert.strictEqual(storage.length, 0);
  });

  it("starts a session on the stored thread", function () {
    const repository = createRepository.run();
    const thread = createThread.run();
    repository.save(target, thread);

    const session = repository.startSession(target);

    assert.deepStrictEqual(session.thread, thread);
  });

  it("lists the targets oldest first", function () {
    const repository = createRepository.run();
    const file = { filePath: "src/config.json" };
    repository.save(target, createThread.run({ updatedAt: "2026-12-13T12:00:00.000Z" }));
    repository.save(file, createThread.run({ filePath: "src/config.json", line: undefined, updatedAt: "2026-12-13T11:00:00.000Z" }));

    assert.deepStrictEqual(repository.targets(), [file, target]);
  });

  it("stores a PR thread under the PR key", function () {
    const storage = new WebStorage();
    const repository = createRepository.run(storage);

    repository.save({}, createThread.run({ filePath: undefined, line: undefined }));

    assert.strictEqual(storage.key(0), "forgejo-ask:spike/demo:1:pr");
  });

  it("lists a PR thread as an empty target", function () {
    const repository = createRepository.run();
    repository.save({}, createThread.run({ filePath: undefined, line: undefined }));

    assert.deepStrictEqual(repository.targets(), [{}]);
  });

  it("stores an orphan under the orphan key", function () {
    const storage = new WebStorage();
    const repository = createRepository.run(storage);

    repository.save({ ...target, orphaned: true }, createThread.run({ orphaned: true }));

    assert.strictEqual(storage.key(0), "forgejo-ask:spike/demo:1:src/Greeter.ts:orphan-right3");
  });

  it("lists an orphan as an orphaned target", function () {
    const repository = createRepository.run();
    repository.save({ ...target, orphaned: true }, createThread.run({ orphaned: true }));

    assert.deepStrictEqual(repository.targets(), [{ ...target, orphaned: true }]);
  });

  it("doesn't count an orphan as its line's thread", function () {
    const repository = createRepository.run();
    repository.save({ ...target, orphaned: true }, createThread.run({ orphaned: true }));

    assert.strictEqual(repository.hasThread(target), false);
  });

  it("moves a thread to another line", function () {
    const repository = createRepository.run();
    const to = { filePath: "src/Greeter.ts", line: { side: "right" as const, number: 4 } };
    repository.save(target, createThread.run());

    repository.move(target, to);

    assert.deepStrictEqual(repository.targets(), [to]);
  });

  it("moves a thread to its orphan key", function () {
    const repository = createRepository.run();
    const orphan = { ...target, orphaned: true };
    repository.save(target, createThread.run());

    repository.move(target, orphan);

    const moved = repository.find(orphan);
    if (moved === undefined) {
      assert.fail("orphan should be stored");
    }
    assert.strictEqual(moved.orphaned, true);
  });

  it("clears the orphan flag when an orphan moves back", function () {
    const repository = createRepository.run();
    const orphan = { ...target, orphaned: true };
    repository.save(orphan, createThread.run({ orphaned: true }));

    repository.move(orphan, target);

    const moved = repository.find(target);
    if (moved === undefined) {
      assert.fail("thread should be back on its line");
    }
    assert.strictEqual("orphaned" in moved, false);
  });

  it("refuses to move onto another thread", function () {
    const repository = createRepository.run();
    const to = { filePath: "src/Greeter.ts", line: { side: "right" as const, number: 4 } };
    repository.save(target, createThread.run({ turns: [] }));
    repository.save(to, createThread.run({ line: to.line }));

    const moved = repository.move(target, to);

    assert.deepStrictEqual([moved, repository.hasThread(target)], [false, true]);
  });

  it("refuses to move a missing thread", function () {
    const repository = createRepository.run();
    const to = { filePath: "src/Greeter.ts", line: { side: "right" as const, number: 4 } };

    assert.strictEqual(repository.move(target, to), false);
  });

  describe("on a file view", function () {
    const sha = "c22a0ccf30e9fb0415d38b46ede293ca21930c29";
    const view = { kind: "file" as const, owner: "spike", repo: "p11", refKind: "branch" as const, ref: "feat/x", sha, path: "src/a.ts" };

    it("stores under the branch's key", function () {
      const storage = new WebStorage();
      const repository = createRepository.run(storage, undefined, view);

      repository.save({ filePath: "src/a.ts" }, createThread.run({ filePath: "src/a.ts", line: undefined }));

      assert.strictEqual(storage.key(0), "forgejo-ask:spike/p11:src:branch:feat/x:src/a.ts:file");
    });

    it("lists only the viewed file's threads, not those of a file whose name extends its path with a colon", function () {
      const storage = new WebStorage();
      const other = createRepository.run(storage, undefined, { ...view, path: "src/a.ts:b" });
      other.save({ filePath: "src/a.ts:b" }, createThread.run({ filePath: "src/a.ts:b", line: undefined }));
      const repository = createRepository.run(storage, undefined, view);
      repository.save({ filePath: "src/a.ts" }, createThread.run({ filePath: "src/a.ts", line: undefined }));

      assert.deepStrictEqual(repository.targets(), [{ filePath: "src/a.ts" }]);
    });
  });
});
