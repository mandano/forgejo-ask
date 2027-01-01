import assert from "node:assert";
import { describe, it } from "node:test";
import BrowserStorage from "../../src/storage/BrowserStorage";
import AskModeGuard from "@forgejo-ask/shared/AskModeGuard";
import ToolCallGuard from "@forgejo-ask/shared/ToolCallGuard";
import LineContentGuard from "../../src/threads/LineContentGuard";
import ThreadGuard from "../../src/threads/ThreadGuard";
import ThreadModeRule from "../../src/threads/ThreadModeRule";
import ThreadStore from "../../src/threads/ThreadStore";
import WebStorage from "../storage/WebStorage";
import CreateThread from "./CreateThread";

describe("ThreadStore", function () {
  const createThread = new CreateThread();

  function create(): { store: ThreadStore; storage: BrowserStorage } {
    const storage = new BrowserStorage(new WebStorage());
    const store = new ThreadStore(storage, new ThreadGuard(new AskModeGuard(), new ThreadModeRule(), new LineContentGuard(), new ToolCallGuard()));
    return { store, storage };
  }

  it("loads a saved thread", function () {
    const { store } = create();
    const thread = createThread.run();

    store.save("forgejo-ask:a", thread);

    assert.deepStrictEqual(store.load("forgejo-ask:a"), thread);
  });

  it("returns undefined for a missing thread", function () {
    const { store } = create();

    assert.strictEqual(store.load("forgejo-ask:a"), undefined);
  });

  it("returns undefined for malformed JSON", function () {
    const { store, storage } = create();
    storage.set("forgejo-ask:a", "{");

    assert.strictEqual(store.load("forgejo-ask:a"), undefined);
  });

  it("removes the stored entry completely", function () {
    const { store, storage } = create();
    store.save("forgejo-ask:a", createThread.run());

    store.remove("forgejo-ask:a");

    assert.deepStrictEqual(storage.keys(), []);
  });

  it("lists only the threads under the prefix", function () {
    const { store, storage } = create();
    store.save("forgejo-ask:pr1:a", createThread.run());
    store.save("forgejo-ask:pr2:b", createThread.run());
    storage.set("other", "x");

    const keys = store.list("forgejo-ask:pr1:").map((entry) => entry.key);

    assert.deepStrictEqual(keys, ["forgejo-ask:pr1:a"]);
  });

  it("lists the keys under the prefix, unreadable entries included", function () {
    const { store, storage } = create();
    store.save("forgejo-ask:pr1:a", createThread.run());
    storage.set("forgejo-ask:pr1:b", "{");
    storage.set("other", "x");

    assert.deepStrictEqual(store.keys("forgejo-ask:"), ["forgejo-ask:pr1:a", "forgejo-ask:pr1:b"]);
  });

  it("skips unreadable threads when listing", function () {
    const { store, storage } = create();
    storage.set("forgejo-ask:pr1:a", "{");

    assert.deepStrictEqual(store.list("forgejo-ask:pr1:"), []);
  });
});
