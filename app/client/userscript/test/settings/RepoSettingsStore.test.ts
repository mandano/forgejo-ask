import assert from "node:assert";
import { describe, it } from "node:test";
import AskModeGuard from "@forgejo-ask/shared/AskModeGuard";
import RepoSettingsGuard from "../../src/settings/RepoSettingsGuard";
import RepoSettingsStore from "../../src/settings/RepoSettingsStore";
import ValueStore from "./ValueStore";

describe("RepoSettingsStore", function () {
  const guard = new RepoSettingsGuard(new AskModeGuard());
  const location = { owner: "spike", repo: "demo" };

  function storeOver(values: ValueStore): RepoSettingsStore {
    return new RepoSettingsStore(values, guard, location);
  }

  it("is empty when nothing is stored", function () {
    assert.deepStrictEqual(storeOver(new ValueStore()).load(), {});
  });

  it("stores under the repository's key", function () {
    const values = new ValueStore();

    storeOver(values).save({ mode: "diff" });

    assert.strictEqual(values.values.get("repo:spike/demo"), '{"mode":"diff"}');
  });

  it("reads back saved settings", function () {
    const store = storeOver(new ValueStore());

    store.save({ mode: "checkout", localRepoId: "a".repeat(32) });

    assert.deepStrictEqual(store.load(), { mode: "checkout", localRepoId: "a".repeat(32) });
  });

  it("keeps other repositories apart", function () {
    const values = new ValueStore();
    storeOver(values).save({ mode: "diff" });

    const other = new RepoSettingsStore(values, guard, { owner: "spike", repo: "other" });

    assert.deepStrictEqual(other.load(), {});
  });

  it("removes the key when the settings are empty", function () {
    const values = new ValueStore();
    const store = storeOver(values);
    store.save({ mode: "diff" });

    store.save({});

    assert.strictEqual(values.values.has("repo:spike/demo"), false);
  });

  it("keeps settings that only keep the clone", function () {
    const store = storeOver(new ValueStore());

    store.save({ keepRepoCache: true });

    assert.deepStrictEqual(store.load(), { keepRepoCache: true });
  });

  it("keeps settings that only name a model", function () {
    const store = storeOver(new ValueStore());

    store.save({ model: "local" });

    assert.deepStrictEqual(store.load(), { model: "local" });
  });

  it("forgets the repository's model with the rest", function () {
    const values = new ValueStore();
    const store = storeOver(values);
    store.save({ mode: "diff", model: "local" });

    store.forget();

    assert.deepStrictEqual(store.load(), {});
  });

  it("forgets the repository", function () {
    const values = new ValueStore();
    const store = storeOver(values);
    store.save({ mode: "diff" });

    store.forget();

    assert.strictEqual(values.values.has("repo:spike/demo"), false);
  });

  it("reads broken JSON as empty", function () {
    const values = new ValueStore();
    values.values.set("repo:spike/demo", "{");

    assert.deepStrictEqual(storeOver(values).load(), {});
  });
});
