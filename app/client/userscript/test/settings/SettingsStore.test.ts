import assert from "node:assert";
import { describe, it } from "node:test";
import AskModeGuard from "@forgejo-ask/shared/AskModeGuard";
import SettingsStore from "../../src/settings/SettingsStore";
import ValueStore from "./ValueStore";

describe("SettingsStore", function () {
  function storeOver(values = new ValueStore()): SettingsStore {
    return new SettingsStore(values, new AskModeGuard());
  }

  it("defaults to the local backend without secret", function () {
    const store = storeOver();

    assert.deepStrictEqual(store.load(), { backendUrl: "http://127.0.0.1:8787", secret: "" });
  });

  it("reads back saved settings", function () {
    const store = storeOver();

    store.save({ backendUrl: "http://127.0.0.1:9000", secret: "s3cret", defaultMode: "diff" });

    assert.deepStrictEqual(store.load(), { backendUrl: "http://127.0.0.1:9000", secret: "s3cret", defaultMode: "diff" });
  });

  it("drops a trailing slash from the URL", function () {
    const store = storeOver();

    store.save({ backendUrl: "http://127.0.0.1:9000/", secret: "" });

    assert.strictEqual(store.load().backendUrl, "http://127.0.0.1:9000");
  });

  it("removes the default mode when it is cleared", function () {
    const values = new ValueStore();
    const store = storeOver(values);
    store.save({ backendUrl: "http://127.0.0.1:9000", secret: "", defaultMode: "checkout" });

    store.save({ backendUrl: "http://127.0.0.1:9000", secret: "" });

    assert.strictEqual(values.values.has("defaultMode"), false);
  });

  it("ignores values of the wrong type", function () {
    const values = new ValueStore();
    values.values.set("secret", 42);
    const store = storeOver(values);

    assert.strictEqual(store.load().secret, "");
  });

  it("reads back the default model", function () {
    const store = storeOver();

    store.save({ backendUrl: "http://127.0.0.1:9000", secret: "", defaultModel: "local" });

    assert.strictEqual(store.load().defaultModel, "local");
  });

  it("removes the default model when it is cleared", function () {
    const values = new ValueStore();
    const store = storeOver(values);
    store.save({ backendUrl: "http://127.0.0.1:9000", secret: "", defaultModel: "local" });

    store.save({ backendUrl: "http://127.0.0.1:9000", secret: "" });

    assert.strictEqual(values.values.has("defaultModel"), false);
  });

  it("ignores a default model that isn't a string", function () {
    const values = new ValueStore();
    values.values.set("defaultModel", 7);
    const store = storeOver(values);

    assert.strictEqual(store.load().defaultModel, undefined);
  });

  it("reads back the shown page button", function () {
    const store = storeOver();

    store.save({ backendUrl: "http://127.0.0.1:9000", secret: "", showPageButton: true });

    assert.strictEqual(store.load().showPageButton, true);
  });

  it("reads back the shown file buttons", function () {
    const store = storeOver();

    store.save({ backendUrl: "http://127.0.0.1:9000", secret: "", showFileButtons: true });

    assert.strictEqual(store.load().showFileButtons, true);
  });

  it("removes a button flag when it is turned off", function () {
    const values = new ValueStore();
    const store = storeOver(values);
    store.save({ backendUrl: "http://127.0.0.1:9000", secret: "", showPageButton: true, showFileButtons: true });

    store.save({ backendUrl: "http://127.0.0.1:9000", secret: "", showPageButton: false });

    assert.deepStrictEqual([values.values.has("showPageButton"), values.values.has("showFileButtons")], [false, false]);
  });

  it("treats a button flag of another value as off", function () {
    const values = new ValueStore();
    values.values.set("showPageButton", true);
    const store = storeOver(values);

    assert.strictEqual(store.load().showPageButton, undefined);
  });

  it("ignores an unknown default mode", function () {
    const values = new ValueStore();
    values.values.set("defaultMode", "everything");
    const store = storeOver(values);

    assert.strictEqual(store.load().defaultMode, undefined);
  });

  it("reads back the line buttons' side", function () {
    const store = storeOver();

    store.save({ backendUrl: "http://127.0.0.1:9000", secret: "", lineButtonsAtEnd: true });

    assert.strictEqual(store.load().lineButtonsAtEnd, true);
  });
});
