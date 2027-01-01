import assert from "node:assert";
import { describe, it } from "node:test";
import SettledReload from "../../src/content/SettledReload";
import ExtensionValueStore from "../../src/storage/ExtensionValueStore";
import StorageArea from "../browser/StorageArea";

describe("SettledReload", function () {
  it("reloads only after a write has reached the storage", async function () {
    const area = new StorageArea();
    const steps: string[] = [];
    const set = area.set.bind(area);
    area.set = async function (items) {
      await set(items);
      steps.push("written");
    };
    const values = new ExtensionValueStore(area);
    const reload = new SettledReload(values, () => steps.push("reloaded"));

    values.set("trustedOrigins", "[]");
    await reload.run();

    assert.deepStrictEqual(steps, ["written", "reloaded"]);
  });
});
