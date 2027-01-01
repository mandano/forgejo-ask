import assert from "node:assert";
import { describe, it } from "node:test";
import BrowserStorage from "../../src/storage/BrowserStorage";
import WebStorage from "./WebStorage";

describe("BrowserStorage", function () {
  it("returns undefined for a missing key", function () {
    const storage = new BrowserStorage(new WebStorage());

    assert.strictEqual(storage.get("missing"), undefined);
  });

  it("reads back what it stored", function () {
    const storage = new BrowserStorage(new WebStorage());

    storage.set("a", "1");

    assert.strictEqual(storage.get("a"), "1");
  });

  it("removes a key", function () {
    const storage = new BrowserStorage(new WebStorage());
    storage.set("a", "1");

    storage.remove("a");

    assert.strictEqual(storage.get("a"), undefined);
  });

  it("lists the keys", function () {
    const storage = new BrowserStorage(new WebStorage());
    storage.set("a", "1");
    storage.set("b", "2");

    assert.deepStrictEqual(storage.keys(), ["a", "b"]);
  });
});
