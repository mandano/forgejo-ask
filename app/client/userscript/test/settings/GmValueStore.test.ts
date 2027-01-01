import assert from "node:assert";
import { describe, it } from "node:test";
import GmValueStore from "../../src/settings/GmValueStore";

describe("GmValueStore", function () {
  function storeOver(values: Map<string, unknown>): GmValueStore {
    return new GmValueStore(
      (key) => values.get(key),
      (key, value) => values.set(key, value),
      (key) => values.delete(key),
    );
  }

  it("reads and writes through the GM functions", function () {
    const store = storeOver(new Map<string, unknown>());

    store.set("secret", "s3cret");

    assert.strictEqual(store.get("secret"), "s3cret");
  });

  it("deletes through GM_deleteValue", function () {
    const values = new Map<string, unknown>([["secret", "s3cret"]]);
    const store = storeOver(values);

    store.remove("secret");

    assert.strictEqual(values.has("secret"), false);
  });
});
