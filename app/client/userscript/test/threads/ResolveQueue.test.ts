import assert from "node:assert";
import { describe, it } from "node:test";
import BrowserStorage from "../../src/storage/BrowserStorage";
import ResolveQueue from "../../src/threads/ResolveQueue";
import ResolveClient from "../backend/ResolveClient";
import WebStorage from "../storage/WebStorage";

describe("ResolveQueue", function () {
  it("asks the backend to delete the session", async function () {
    const client = new ResolveClient(true);
    const queue = new ResolveQueue(new BrowserStorage(new WebStorage()), client);

    await queue.add("s1");

    assert.deepStrictEqual(client.sessionIds, ["s1"]);
  });

  it("forgets a session the backend deleted", async function () {
    const storage = new WebStorage();
    const queue = new ResolveQueue(new BrowserStorage(storage), new ResolveClient(true));

    await queue.add("s1");

    assert.strictEqual(storage.length, 0);
  });

  it("keeps a session the backend did not confirm", async function () {
    const storage = new WebStorage();
    const queue = new ResolveQueue(new BrowserStorage(storage), new ResolveClient(false));

    await queue.add("s1");

    assert.strictEqual(storage.getItem("forgejo-ask-resolve:s1"), "");
  });

  it("retries every pending session on flush", async function () {
    const storage = new WebStorage();
    storage.setItem("forgejo-ask-resolve:s1", "");
    storage.setItem("forgejo-ask-resolve:s2", "");
    const client = new ResolveClient(true);
    const queue = new ResolveQueue(new BrowserStorage(storage), client);

    await queue.flush();

    assert.deepStrictEqual([client.sessionIds, storage.length], [["s1", "s2"], 0]);
  });

  it("leaves threads alone on flush", async function () {
    const storage = new WebStorage();
    storage.setItem("forgejo-ask:spike/demo:1:a.ts:file", "{}");
    const client = new ResolveClient(true);
    const queue = new ResolveQueue(new BrowserStorage(storage), client);

    await queue.flush();

    assert.deepStrictEqual([client.sessionIds, storage.length], [[], 1]);
  });
});
