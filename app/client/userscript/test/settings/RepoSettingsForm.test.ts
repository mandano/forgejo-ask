import assert from "node:assert";
import { describe, it } from "node:test";
import RepoCacheClearNote from "../../src/settings/RepoCacheClearNote";
import RepoSettingsForm from "../../src/settings/RepoSettingsForm";
import CreateCapabilities from "../app/CreateCapabilities";
import CreateSettingsForm from "./CreateSettingsForm";

describe("RepoSettingsForm", function () {
  const capabilities = new CreateCapabilities();
  const a = capabilities.clone(CreateCapabilities.CLONE_A, "projects/a");
  const b = capabilities.clone(CreateCapabilities.CLONE_B, "projects/b");
  const unset = "same as above";

  it("names the repository", function () {
    const { repoForm } = new CreateSettingsForm().run();

    assert.strictEqual(repoForm.view(unset, unset).name, "spike/demo");
  });

  it("shows the given text for the unset mode", function () {
    const { repoForm } = new CreateSettingsForm().run();

    assert.strictEqual(repoForm.view("same as above (only the diff)", unset).unsetModeLabel, "same as above (only the diff)");
  });

  it("knows no backend default while the backend is unknown", function () {
    const { repoForm } = new CreateSettingsForm().run();

    assert.strictEqual(repoForm.backendDefaultMode, undefined);
  });

  it("reports the backend's default mode", async function () {
    const setup = new CreateSettingsForm().run();
    setup.client.reply = capabilities.run({ defaultMode: "diff" });
    await setup.repoForm.refresh();

    assert.strictEqual(setup.repoForm.backendDefaultMode, "diff");
  });

  it("falls back to the global mode", async function () {
    const setup = new CreateSettingsForm().run();
    setup.client.reply = capabilities.run();
    await setup.repoForm.refresh();

    assert.strictEqual(setup.repoForm.fallbackMode("diff"), "diff");
  });

  it("falls back to the backend's default when the global mode is off", async function () {
    const setup = new CreateSettingsForm().run();
    setup.client.reply = capabilities.run({ modes: ["checkout"], defaultMode: "checkout" });
    await setup.repoForm.refresh();

    assert.strictEqual(setup.repoForm.fallbackMode("diff"), "checkout");
  });

  it("falls back to nothing known while the backend is unknown and no global mode is set", function () {
    const { repoForm } = new CreateSettingsForm().run();

    assert.strictEqual(repoForm.fallbackMode(undefined), undefined);
  });

  it("shows the saved mode", function () {
    const { repoForm, repoSettings } = new CreateSettingsForm().run();
    repoSettings.save({ mode: "diff" });

    assert.strictEqual(repoForm.view(unset, unset).mode, "diff");
  });

  it("shows the given text for the unset model", function () {
    const { repoForm } = new CreateSettingsForm().run();

    assert.strictEqual(repoForm.view(unset, "same as above (Opus, Anthropic API)").unsetModelLabel, "same as above (Opus, Anthropic API)");
  });

  it("shows the saved model", function () {
    const { repoForm, repoSettings } = new CreateSettingsForm().run();
    repoSettings.save({ model: "local" });

    assert.strictEqual(repoForm.view(unset, unset).model, "local");
  });

  it("saves the model", function () {
    const { repoForm, repoSettings } = new CreateSettingsForm().run();

    repoForm.save({ backendUrl: "http://127.0.0.1:8787", secret: "", repoModel: "local" });

    assert.strictEqual(repoSettings.load().model, "local");
  });

  it("lists no models while the backend is unknown", function () {
    const { repoForm } = new CreateSettingsForm().run();

    assert.strictEqual(repoForm.offeredModels, undefined);
  });

  it("reports the backend's default model", async function () {
    const setup = new CreateSettingsForm().run();
    setup.client.reply = capabilities.withModels();
    await setup.repoForm.refresh();

    assert.deepStrictEqual(setup.repoForm.backendDefaultModel, CreateCapabilities.OPUS);
  });

  it("falls back to the global model", async function () {
    const setup = new CreateSettingsForm().run();
    setup.client.reply = capabilities.withModels();
    await setup.repoForm.refresh();

    assert.deepStrictEqual(setup.repoForm.fallbackModel("local"), CreateCapabilities.LOCAL);
  });

  it("falls back to the backend's default model when the global one isn't listed", async function () {
    const setup = new CreateSettingsForm().run();
    setup.client.reply = capabilities.withModels();
    await setup.repoForm.refresh();

    assert.deepStrictEqual(setup.repoForm.fallbackModel("gpt"), CreateCapabilities.OPUS);
  });

  it("says when the backend can't be reached", function () {
    const { repoForm } = new CreateSettingsForm().run();

    assert.strictEqual(repoForm.view(unset, unset).localRepoNote, "The backend can't be reached, so its local clones are unknown.");
  });

  it("says when the backend rejected the secret", async function () {
    const setup = new CreateSettingsForm().run();
    setup.client.reply = "secret-rejected";
    await setup.capabilities.refresh();

    assert.strictEqual(setup.repoForm.view(unset, unset).localRepoNote, "The backend rejected the secret, so its local clones are unknown.");
  });

  it("says when the cached code wasn't cleared because the backend rejected the secret", async function () {
    const setup = new CreateSettingsForm().run();
    setup.cache.reply = "secret-rejected";

    const text = await setup.repoForm.clearCache();

    assert.strictEqual(text, "The backend rejected the secret, so nothing was cleared.");
  });

  it("says when no local clone was found", async function () {
    const setup = new CreateSettingsForm().run();
    setup.client.reply = capabilities.run();
    await setup.repoForm.refresh();

    assert.strictEqual(setup.repoForm.view(unset, unset).localRepoNote, RepoSettingsForm.NONE_FOUND);
  });

  it("chooses the only clone and names it", async function () {
    const setup = new CreateSettingsForm().run();
    setup.client.reply = capabilities.run({ localRepos: [a] });
    await setup.repoForm.refresh();

    const view = setup.repoForm.view(unset, unset);

    assert.deepStrictEqual(
      [view.localRepoId, view.localRepoNote],
      [a.id, "Checkouts borrow git objects from projects/a. Your folder is only read, never written."],
    );
  });

  it("offers several clones without choosing one", async function () {
    const setup = new CreateSettingsForm().run();
    setup.client.reply = capabilities.run({ localRepos: [a, b] });
    await setup.repoForm.refresh();

    const view = setup.repoForm.view(unset, unset);

    assert.deepStrictEqual([view.localRepos, view.localRepoId], [[a, b], undefined]);
  });

  it("rejects a clone the backend doesn't offer", async function () {
    const setup = new CreateSettingsForm().run();
    setup.client.reply = capabilities.run({ localRepos: [a] });
    await setup.repoForm.refresh();

    const error = setup.repoForm.validate({ backendUrl: "", secret: "", localRepoId: b.id });

    assert.strictEqual(error, RepoSettingsForm.UNKNOWN_CLONE);
  });

  it("saves the mode and the picked clone", async function () {
    const setup = new CreateSettingsForm().run();
    setup.client.reply = capabilities.run({ localRepos: [a, b] });
    await setup.repoForm.refresh();

    setup.repoForm.save({ backendUrl: "", secret: "", repoMode: "checkout", localRepoId: b.id });

    assert.deepStrictEqual(setup.repoSettings.load(), { mode: "checkout", localRepoId: b.id });
  });

  it("keeps the saved clone while the backend is unknown", function () {
    const setup = new CreateSettingsForm().run();
    setup.repoSettings.save({ localRepoId: a.id });

    setup.repoForm.save({ backendUrl: "", secret: "", repoMode: "diff" });

    assert.deepStrictEqual(setup.repoSettings.load(), { mode: "diff", localRepoId: a.id });
  });

  it("forgets the repository", function () {
    const setup = new CreateSettingsForm().run();
    setup.repoSettings.save({ mode: "diff", localRepoId: a.id });

    setup.repoForm.forget();

    assert.deepStrictEqual(setup.repoSettings.load(), {});
  });

  it("shows whether the clone is kept", function () {
    const { repoForm, repoSettings } = new CreateSettingsForm().run();
    repoSettings.save({ keepRepoCache: true });

    assert.strictEqual(repoForm.view(unset, unset).keepRepoCache, true);
  });

  it("says how long a kept clone lasts", async function () {
    const setup = new CreateSettingsForm().run();
    setup.client.reply = capabilities.run({ repoCacheDays: 14 });
    await setup.repoForm.refresh();

    assert.strictEqual(setup.repoForm.view(unset, unset).repoCacheNote, "A kept clone is deleted 14 days after its last use.");
  });

  it("says a single day without a plural", async function () {
    const setup = new CreateSettingsForm().run();
    setup.client.reply = capabilities.run({ repoCacheDays: 1 });
    await setup.repoForm.refresh();

    assert.strictEqual(setup.repoForm.view(unset, unset).repoCacheNote, "A kept clone is deleted 1 day after its last use.");
  });

  it("hides the keep controls when the backend can't keep clones", async function () {
    const setup = new CreateSettingsForm().run();
    setup.client.reply = capabilities.run();
    await setup.repoForm.refresh();

    assert.strictEqual(setup.repoForm.view(unset, unset).repoCacheNote, undefined);
  });

  it("saves the choice to keep the clone", function () {
    const setup = new CreateSettingsForm().run();

    setup.repoForm.save({ backendUrl: "", secret: "", keepRepoCache: true });

    assert.deepStrictEqual(setup.repoSettings.load(), { keepRepoCache: true });
  });

  it("keeps the saved choice when the popup didn't show it", function () {
    const setup = new CreateSettingsForm().run();
    setup.repoSettings.save({ keepRepoCache: true });

    setup.repoForm.save({ backendUrl: "", secret: "", repoMode: "diff" });

    assert.deepStrictEqual(setup.repoSettings.load(), { mode: "diff", keepRepoCache: true });
  });

  it("clears the kept clone when keeping is turned off", function () {
    const setup = new CreateSettingsForm().run();
    setup.repoSettings.save({ keepRepoCache: true });

    setup.repoForm.save({ backendUrl: "", secret: "", keepRepoCache: false });

    assert.deepStrictEqual(setup.cache.cleared, ["spike/demo"]);
  });

  it("clears nothing when keeping stays on", function () {
    const setup = new CreateSettingsForm().run();
    setup.repoSettings.save({ keepRepoCache: true });

    setup.repoForm.save({ backendUrl: "", secret: "", keepRepoCache: true });

    assert.deepStrictEqual(setup.cache.cleared, []);
  });

  it("clears nothing when keeping was off", function () {
    const setup = new CreateSettingsForm().run();

    setup.repoForm.save({ backendUrl: "", secret: "", keepRepoCache: false });

    assert.deepStrictEqual(setup.cache.cleared, []);
  });

  it("clears the kept clone when the repository is forgotten", function () {
    const setup = new CreateSettingsForm().run();
    setup.repoSettings.save({ keepRepoCache: true });

    setup.repoForm.forget();

    assert.deepStrictEqual(setup.cache.cleared, ["spike/demo"]);
  });

  it("clears nothing when a repository that kept nothing is forgotten", function () {
    const setup = new CreateSettingsForm().run();
    setup.repoSettings.save({ mode: "diff" });

    setup.repoForm.forget();

    assert.deepStrictEqual(setup.cache.cleared, []);
  });

  it("clears the repository's cached code on request", async function () {
    const setup = new CreateSettingsForm().run();

    await setup.repoForm.clearCache();

    assert.deepStrictEqual(setup.cache.cleared, ["spike/demo"]);
  });

  it("says what clearing did", async function () {
    const setup = new CreateSettingsForm().run();
    setup.cache.reply = { deleted: 0, inUse: 1 };

    const text = await setup.repoForm.clearCache();

    assert.strictEqual(text, RepoCacheClearNote.IN_USE);
  });
});
