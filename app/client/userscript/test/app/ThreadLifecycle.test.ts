import assert from "node:assert";
import { describe, it } from "node:test";
import WebStorage from "../storage/WebStorage";
import CreateThread from "../threads/CreateThread";
import CreateThreadRepository from "../threads/CreateThreadRepository";
import ResolveQueue from "../threads/ResolveQueue";
import CreateThreadLifecycle from "./CreateThreadLifecycle";

describe("ThreadLifecycle", function () {
  const target = { filePath: "src/Greeter.ts", line: { side: "right" as const, number: 3 } };
  const content = { text: "    // greets", before: ["  greet(name: string) {"], after: ["    return 1;"] };

  it("saves a thread in the repository", function () {
    const storage = new WebStorage();
    const lifecycle = new CreateThreadLifecycle().run(new CreateThreadRepository().run(storage));

    void lifecycle.save(target, new CreateThread().run());

    assert.strictEqual(storage.length, 1);
  });

  it("names the key of a target's thread", function () {
    const lifecycle = new CreateThreadLifecycle().run(new CreateThreadRepository().run());

    assert.strictEqual(lifecycle.keyOf(target), "forgejo-ask:spike/demo:1:src/Greeter.ts:right3");
  });

  it("stores the line's content once the diff is read", async function () {
    const repository = new CreateThreadRepository().run();
    const lifecycle = new CreateThreadLifecycle().run(repository);

    await lifecycle.save(target, new CreateThread().run());

    const stored = repository.find(target);
    if (stored === undefined || stored.content === undefined) {
      assert.fail("thread should have content");
    }
    assert.strictEqual(stored.content.text, "    // greets");
  });

  it("keeps the content of an earlier save", async function () {
    const repository = new CreateThreadRepository().run();
    repository.save(target, new CreateThread().run({ content }));
    const lifecycle = new CreateThreadLifecycle().run(repository);

    await lifecycle.save(target, new CreateThread().run());

    const stored = repository.find(target);
    if (stored === undefined) {
      assert.fail("thread should be stored");
    }
    assert.deepStrictEqual(stored.content, content);
  });

  it("starts a session on the stored thread", function () {
    const repository = new CreateThreadRepository().run();
    const thread = new CreateThread().run();
    repository.save(target, thread);
    const lifecycle = new CreateThreadLifecycle().run(repository);

    const session = lifecycle.startSession(target);

    assert.deepStrictEqual(session.thread, thread);
  });

  it("deletes the thread on resolve", function () {
    const storage = new WebStorage();
    const repository = new CreateThreadRepository().run(storage);
    repository.save(target, new CreateThread().run());
    const lifecycle = new CreateThreadLifecycle().run(repository);

    lifecycle.resolve(target, undefined);

    assert.strictEqual(storage.length, 0);
  });

  it("queues the backend session on resolve", function () {
    const resolves = new ResolveQueue();
    const lifecycle = new CreateThreadLifecycle().run(new CreateThreadRepository().run(), resolves);

    lifecycle.resolve(target, "s1");

    assert.deepStrictEqual(resolves.added, ["s1"]);
  });

  it("queues nothing for a thread without session", function () {
    const resolves = new ResolveQueue();
    const lifecycle = new CreateThreadLifecycle().run(new CreateThreadRepository().run(), resolves);

    lifecycle.resolve(target, undefined);

    assert.deepStrictEqual(resolves.added, []);
  });
});
