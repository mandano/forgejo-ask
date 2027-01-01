import assert from "node:assert";
import { describe, it } from "node:test";
import AskModeGuard from "@forgejo-ask/shared/AskModeGuard";
import SettingsStore from "userscript/settings/SettingsStore";
import BackendAddress from "../../src/relay/BackendAddress";
import ExtensionValueStore from "../../src/storage/ExtensionValueStore";
import StorageArea from "../browser/StorageArea";

describe("BackendAddress", function () {
  function create(area: StorageArea): BackendAddress {
    const values = new ExtensionValueStore(area);
    const settings = new SettingsStore(values, new AskModeGuard());
    return new BackendAddress(values, settings);
  }

  it("answers the stored address", async function () {
    const area = new StorageArea();
    area.values.set("backendUrl", "http://localhost:9000");

    assert.strictEqual(await create(area).load(), "http://localhost:9000");
  });

  it("answers the default address when none is stored", async function () {
    assert.strictEqual(await create(new StorageArea()).load(), SettingsStore.DEFAULT_URL);
  });

  it("answers an address that was stored after the last request", async function () {
    const area = new StorageArea();
    const address = create(area);
    await address.load();
    area.values.set("backendUrl", "http://localhost:9000");

    assert.strictEqual(await address.load(), "http://localhost:9000");
  });

  it("answers nothing when the storage can't be read", async function () {
    const area = new StorageArea();
    area.get = () => Promise.reject(new Error("Extension context invalidated."));

    assert.strictEqual(await create(area).load(), undefined);
  });
});
