import assert from "node:assert";
import { describe, it } from "node:test";
import ResolveQueue from "../../src/threads/ResolveQueue";
import CreateOpenThreadsList from "./CreateOpenThreadsList";
import CreateThread from "./CreateThread";

describe("OpenThreadsList", function () {
  const createList = new CreateOpenThreadsList();
  const createThread = new CreateThread();

  function settled(): Promise<void> {
    return new Promise((resolve) => setImmediate(resolve));
  }

  it("lists the threads of every page, the latest change first", function () {
    const { list, store } = createList.run();
    store.save(CreateOpenThreadsList.PR_KEY, createThread.run({ updatedAt: "2026-12-20T10:00:00.000Z" }));
    store.save(CreateOpenThreadsList.COMMIT_KEY, createThread.run({ filePath: undefined, line: undefined, updatedAt: "2026-12-21T10:00:00.000Z" }));
    store.save(CreateOpenThreadsList.FILE_KEY, createThread.run({ line: undefined, updatedAt: "2026-12-19T10:00:00.000Z" }));

    const keys = list.threads().map((listed) => listed.key);

    assert.deepStrictEqual(keys, [CreateOpenThreadsList.COMMIT_KEY, CreateOpenThreadsList.PR_KEY, CreateOpenThreadsList.FILE_KEY]);
  });

  it("lists a thread with its page", function () {
    const { list, store } = createList.run();
    store.save(CreateOpenThreadsList.PR_KEY, createThread.run());

    const scopes = list.threads().map((listed) => listed.scope);

    assert.deepStrictEqual(scopes, [{ kind: "pr", owner: "spike", repo: "demo", number: 1 }]);
  });

  it("leaves out entries that aren't threads", function () {
    const { list, storage } = createList.run();
    storage.setItem("forgejo-ask:spike/demo:1:a.ts:file", "{");
    storage.setItem(`${ResolveQueue.NAMESPACE}session-1`, "");

    assert.deepStrictEqual(list.threads(), []);
  });

  it("resolves one thread and leaves the others", function () {
    const { list, store } = createList.run();
    store.save(CreateOpenThreadsList.PR_KEY, createThread.run());
    store.save(CreateOpenThreadsList.COMMIT_KEY, createThread.run());

    list.resolve(CreateOpenThreadsList.PR_KEY);

    assert.deepStrictEqual(store.keys("forgejo-ask:"), [CreateOpenThreadsList.COMMIT_KEY]);
  });

  it("queues the resolved thread's backend session", function () {
    const { list, store, resolves } = createList.run();
    store.save(CreateOpenThreadsList.PR_KEY, createThread.run({ sessionId: "session-1", mode: "checkout" }));

    list.resolve(CreateOpenThreadsList.PR_KEY);

    assert.deepStrictEqual(resolves.added, ["session-1"]);
  });

  it("queues nothing for a thread without a backend session", function () {
    const { list, store, resolves } = createList.run();
    store.save(CreateOpenThreadsList.PR_KEY, createThread.run());

    list.resolve(CreateOpenThreadsList.PR_KEY);

    assert.deepStrictEqual(resolves.added, []);
  });

  it("returns the resolved key", function () {
    const { list, store } = createList.run();
    store.save(CreateOpenThreadsList.PR_KEY, createThread.run());

    assert.deepStrictEqual(list.resolve(CreateOpenThreadsList.PR_KEY), [CreateOpenThreadsList.PR_KEY]);
  });

  it("clears every thread entry, unreadable ones included", function () {
    const { list, store, storage } = createList.run();
    store.save(CreateOpenThreadsList.PR_KEY, createThread.run());
    store.save(CreateOpenThreadsList.FILE_KEY, createThread.run());
    storage.setItem("forgejo-ask:spike/demo:2:a.ts:file", "{");

    list.clearAll();

    assert.deepStrictEqual(store.keys("forgejo-ask:"), []);
  });

  it("keeps the resolve queue and other entries when clearing", function () {
    const { list, store, storage } = createList.run();
    store.save(CreateOpenThreadsList.PR_KEY, createThread.run());
    storage.setItem(`${ResolveQueue.NAMESPACE}session-9`, "");
    storage.setItem("other", "x");

    list.clearAll();

    const left = [storage.getItem(`${ResolveQueue.NAMESPACE}session-9`), storage.getItem("other")];
    assert.deepStrictEqual(left, ["", "x"]);
  });

  it("queues every cleared thread's backend session", async function () {
    const { list, store, resolves } = createList.run();
    store.save(CreateOpenThreadsList.PR_KEY, createThread.run({ sessionId: "session-1", mode: "checkout" }));
    store.save(CreateOpenThreadsList.COMMIT_KEY, createThread.run());
    store.save(CreateOpenThreadsList.FILE_KEY, createThread.run({ sessionId: "session-2", mode: "checkout" }));

    list.clearAll();
    await settled();

    assert.deepStrictEqual(resolves.added.toSorted(), ["session-1", "session-2"]);
  });

  it("returns every cleared key", function () {
    const { list, store, storage } = createList.run();
    store.save(CreateOpenThreadsList.PR_KEY, createThread.run());
    storage.setItem("forgejo-ask:spike/demo:2:a.ts:file", "{");

    const keys = list.clearAll();

    assert.deepStrictEqual(keys.toSorted(), [CreateOpenThreadsList.PR_KEY, "forgejo-ask:spike/demo:2:a.ts:file"].toSorted());
  });
});
