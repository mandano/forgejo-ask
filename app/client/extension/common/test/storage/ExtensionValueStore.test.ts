import assert from "node:assert";
import { beforeEach, describe, it } from "node:test";
import AskModeGuard from "@forgejo-ask/shared/AskModeGuard";
import SettingsStore from "userscript/settings/SettingsStore";
import ExtensionValueStore from "../../src/storage/ExtensionValueStore";
import StorageArea from "../browser/StorageArea";

describe("ExtensionValueStore", function () {
  let area: StorageArea;

  beforeEach(function () {
    area = new StorageArea();
  });

  async function loaded(): Promise<ExtensionValueStore> {
    const store = new ExtensionValueStore(area);
    await store.load();
    return store;
  }

  /** Long enough for a read the store started to come back. */
  async function answered(): Promise<void> {
    await area.get(null);
    await area.get(null);
  }

  it("has every stored value after loading", async function () {
    area.values.set("backendUrl", "http://127.0.0.1:8787");
    area.values.set("secret", "s3cret");

    const store = await loaded();

    const values = [store.get("backendUrl"), store.get("secret")];
    assert.deepStrictEqual(values, ["http://127.0.0.1:8787", "s3cret"]);
  });

  it("has no value for a key that isn't stored", async function () {
    const store = await loaded();

    assert.strictEqual(store.get("secret"), undefined);
  });

  it("rejects loading when the storage can't be read", async function () {
    area.get = () => Promise.reject(new Error("no storage"));
    const store = new ExtensionValueStore(area);

    await assert.rejects(store.load(), /no storage/);
  });

  it("returns a written value at once", async function () {
    const store = await loaded();

    store.set("secret", "new");

    assert.strictEqual(store.get("secret"), "new");
  });

  it("writes a value to the storage", async function () {
    const store = await loaded();

    store.set("secret", "new");
    await store.settled();

    assert.strictEqual(area.values.get("secret"), "new");
  });

  it("forgets a removed value at once", async function () {
    area.values.set("secret", "s3cret");
    const store = await loaded();

    store.remove("secret");

    assert.strictEqual(store.get("secret"), undefined);
  });

  it("removes a value from the storage", async function () {
    area.values.set("repo:spike/demo", "{}");
    const store = await loaded();

    store.remove("repo:spike/demo");
    await store.settled();

    assert.strictEqual(area.values.has("repo:spike/demo"), false);
  });

  it("takes over a value another tab wrote", async function () {
    const store = await loaded();
    const otherTab = await loaded();

    otherTab.set("trustedOrigins", "[]");
    area.deliver();
    await answered();

    assert.strictEqual(store.get("trustedOrigins"), "[]");
  });

  it("forgets a value another tab removed", async function () {
    area.values.set("secret", "s3cret");
    const store = await loaded();
    const otherTab = await loaded();

    otherTab.remove("secret");
    area.deliver();
    await answered();

    assert.strictEqual(store.get("secret"), undefined);
  });

  it("keeps the newest of two writes when the event of the first comes late", async function () {
    const store = await loaded();
    store.set("defaultMode", "diff");
    store.set("defaultMode", "checkout");
    await store.settled();

    area.deliver();
    await answered();

    assert.strictEqual(store.get("defaultMode"), "checkout");
  });

  it("keeps a value written while another tab's change is being read", async function () {
    const store = await loaded();
    const otherTab = await loaded();
    otherTab.set("secret", "theirs");
    area.deliver();

    store.set("secret", "ours");
    await answered();

    assert.strictEqual(store.get("secret"), "ours");
  });

  it("goes back to the stored value when a write fails", async function () {
    area.values.set("secret", "stored");
    const store = await loaded();
    area.failing = true;

    store.set("secret", "new");
    await store.settled();

    assert.strictEqual(store.get("secret"), "stored");
  });

  it("goes back to the stored value when a removal fails", async function () {
    area.values.set("secret", "stored");
    const store = await loaded();
    area.failing = true;

    store.remove("secret");
    await store.settled();

    assert.strictEqual(store.get("secret"), "stored");
  });

  it("settles only after a write has reached the storage", async function () {
    const store = await loaded();
    const steps: string[] = [];
    const set = area.set.bind(area);
    area.set = async function (items) {
      await set(items);
      steps.push("written");
    };

    store.set("secret", "new");
    await store.settled();
    steps.push("settled");

    assert.deepStrictEqual(steps, ["written", "settled"]);
  });

  it("lists its keys", async function () {
    area.values.set("secret", "s3cret");
    const store = await loaded();

    assert.deepStrictEqual(store.keys(), ["secret"]);
  });

  it("forgets values that were removed since the last read", async function () {
    area.values.set("secret", "s3cret");
    const store = await loaded();
    area.values.delete("secret");

    await store.read();

    assert.strictEqual(store.get("secret"), undefined);
  });

  it("leaves a value of the wrong type to the settings' own check", async function () {
    area.values.set("secret", 42);
    const store = await loaded();
    const settings = new SettingsStore(store, new AskModeGuard());

    assert.strictEqual(settings.load().secret, "");
  });
});
