import assert from "node:assert";
import { describe, it } from "node:test";
import AskModeGuard from "@forgejo-ask/shared/AskModeGuard";
import RepoCacheClearNote from "../../src/settings/RepoCacheClearNote";
import SettingsForm from "../../src/settings/SettingsForm";
import SettingsStore from "../../src/settings/SettingsStore";
import CreateCapabilities from "../app/CreateCapabilities";
import CreateSettingsForm from "./CreateSettingsForm";
import ValueStore from "./ValueStore";

describe("SettingsForm", function () {
  const input = { backendUrl: "http://127.0.0.1:9000", secret: "" };

  it("shows the URL but never the secret", async function () {
    const { form } = new CreateSettingsForm().run();

    const view = await form.open();

    assert.deepStrictEqual([view.backendUrl, view.secretSet, JSON.stringify(view).includes("s3cret")], ["http://127.0.0.1:8787", true, false]);
  });

  it("asks the backend when it opens", async function () {
    const { form, client } = new CreateSettingsForm().run();

    await form.open();

    assert.deepStrictEqual(client.repos, ["spike/demo"]);
  });

  it("marks modes the backend doesn't allow", async function () {
    const setup = new CreateSettingsForm().run();
    setup.client.reply = new CreateCapabilities().run({ modes: ["diff"], defaultMode: "diff" });

    const view = await setup.form.open();

    assert.deepStrictEqual(view.modes, [
      { mode: "diff", label: "only the diff" },
      { mode: "checkout", label: "checkout (not enabled on the backend)" },
      { mode: "working-copy", label: "your working copy (not enabled on the backend)" },
    ]);
  });

  it("names the backend's default mode as the unset choice", async function () {
    const setup = new CreateSettingsForm().run();
    setup.client.reply = new CreateCapabilities().run({ defaultMode: "diff" });

    const view = await setup.form.open();

    assert.strictEqual(view.unsetModeLabel, "only the diff (default)");
  });

  it("says the default is unknown when the backend isn't reached", async function () {
    const { form } = new CreateSettingsForm().run();

    const view = await form.open();

    assert.strictEqual(view.unsetModeLabel, "default (backend not reached)");
  });

  it("says the default mode is unknown because the backend rejected the secret", async function () {
    const setup = new CreateSettingsForm().run();
    setup.client.reply = "secret-rejected";

    const view = await setup.form.open();

    assert.strictEqual(view.unsetModeLabel, "default (secret rejected)");
  });

  it("says the default model is unknown because the backend rejected the secret", async function () {
    const setup = new CreateSettingsForm().run();
    setup.client.reply = "secret-rejected";

    const view = await setup.form.open();

    assert.strictEqual(view.unsetModelLabel, "default (secret rejected)");
  });

  it("says the backend sets the default outside a pull request", async function () {
    const settings = new SettingsStore(new ValueStore(), new AskModeGuard());
    const form = new CreateSettingsForm().outside(settings);

    const view = await form.open();

    assert.strictEqual(view.unsetModeLabel, "default (set by the backend)");
  });

  it("names the global mode as the repository's fallback", async function () {
    const setup = new CreateSettingsForm().run();
    setup.client.reply = new CreateCapabilities().run();
    setup.settings.save({ ...setup.settings.load(), defaultMode: "diff" });

    const view = await setup.form.open();

    if (view.repo === undefined) {
      assert.fail("the repository part should be shown");
    }
    assert.strictEqual(view.repo.unsetModeLabel, "same as above (only the diff)");
  });

  it("names the backend's default as the repository's fallback when the global mode is off", async function () {
    const setup = new CreateSettingsForm().run();
    setup.client.reply = new CreateCapabilities().run({ modes: ["checkout"], defaultMode: "checkout" });
    setup.settings.save({ ...setup.settings.load(), defaultMode: "diff" });

    const view = await setup.form.open();

    if (view.repo === undefined) {
      assert.fail("the repository part should be shown");
    }
    assert.strictEqual(view.repo.unsetModeLabel, "same as above (checkout)");
  });

  it("names the backend's default as the repository's fallback without a global mode", async function () {
    const setup = new CreateSettingsForm().run();
    setup.client.reply = new CreateCapabilities().run();

    const view = await setup.form.open();

    if (view.repo === undefined) {
      assert.fail("the repository part should be shown");
    }
    assert.strictEqual(view.repo.unsetModeLabel, "same as above (checkout)");
  });

  it("names no fallback for the repository while nothing is known", async function () {
    const { form } = new CreateSettingsForm().run();

    const view = await form.open();

    if (view.repo === undefined) {
      assert.fail("the repository part should be shown");
    }
    assert.strictEqual(view.repo.unsetModeLabel, "same as above");
  });

  it("offers the backend's models", async function () {
    const setup = new CreateSettingsForm().run();
    setup.client.reply = new CreateCapabilities().withModels();

    const view = await setup.form.open();

    assert.deepStrictEqual(view.models, [
      { id: "opus", label: "Opus (Anthropic API)" },
      { id: "local", label: "Qwen (local, nothing leaves this machine), not for checkout" },
    ]);
  });

  it("shows the saved default model", async function () {
    const setup = new CreateSettingsForm().run();
    setup.client.reply = new CreateCapabilities().withModels();
    setup.settings.save({ ...setup.settings.load(), defaultModel: "local" });

    const view = await setup.form.open();

    assert.strictEqual(view.defaultModel, "local");
  });

  it("names the backend's default model as the unset choice", async function () {
    const setup = new CreateSettingsForm().run();
    setup.client.reply = new CreateCapabilities().withModels();

    const view = await setup.form.open();

    assert.strictEqual(view.unsetModelLabel, "Opus (Anthropic API, default)");
  });

  it("says the backend decides the model outside a pull request", async function () {
    const settings = new SettingsStore(new ValueStore(), new AskModeGuard());
    const form = new CreateSettingsForm().outside(settings);

    const view = await form.open();

    assert.strictEqual(view.unsetModelLabel, "default (set by the backend)");
  });

  it("names the global model as the repository's fallback", async function () {
    const setup = new CreateSettingsForm().run();
    setup.client.reply = new CreateCapabilities().withModels();
    setup.settings.save({ ...setup.settings.load(), defaultModel: "local" });

    const view = await setup.form.open();

    if (view.repo === undefined) {
      assert.fail("the repository part should be shown");
    }
    assert.strictEqual(view.repo.unsetModelLabel, "same as above (Qwen, local, nothing leaves this machine)");
  });

  it("shows the repository's saved model", async function () {
    const setup = new CreateSettingsForm().run();
    setup.client.reply = new CreateCapabilities().withModels();
    setup.repoSettings.save({ model: "local" });

    const view = await setup.form.open();

    if (view.repo === undefined) {
      assert.fail("the repository part should be shown");
    }
    assert.strictEqual(view.repo.model, "local");
  });

  it("has no repository part outside a pull request", async function () {
    const settings = new SettingsStore(new ValueStore(), new AskModeGuard());
    const form = new CreateSettingsForm().outside(settings);

    const view = await form.open();

    assert.strictEqual(view.repo, undefined);
  });

  it("shows both optional buttons as off by default", async function () {
    const { form } = new CreateSettingsForm().run();

    const view = await form.open();

    assert.deepStrictEqual([view.showPageButton, view.showFileButtons], [false, false]);
  });

  it("shows the saved optional buttons", async function () {
    const { form, settings } = new CreateSettingsForm().run();
    settings.save({ ...settings.load(), showPageButton: true, showFileButtons: true });

    const view = await form.open();

    assert.deepStrictEqual([view.showPageButton, view.showFileButtons], [true, true]);
  });

  it("saves the optional buttons", function () {
    const { form, settings } = new CreateSettingsForm().run();

    form.save({ ...input, showPageButton: true, showFileButtons: true });

    assert.deepStrictEqual([settings.load().showPageButton, settings.load().showFileButtons], [true, true]);
  });

  it("shows the saved side of the line buttons", async function () {
    const { form, settings } = new CreateSettingsForm().run();
    settings.save({ ...settings.load(), lineButtonsAtEnd: true });

    const view = await form.open();

    assert.strictEqual(view.lineButtonsAtEnd, true);
  });

  it("saves the side of the line buttons", function () {
    const { form, settings } = new CreateSettingsForm().run();

    form.save({ ...input, lineButtonsAtEnd: true });

    assert.strictEqual(settings.load().lineButtonsAtEnd, true);
  });

  it("rejects a URL that isn't http or https", function () {
    const { form } = new CreateSettingsForm().run();

    const error = form.save({ ...input, backendUrl: "file:///etc/passwd" });

    assert.strictEqual(error, SettingsForm.BAD_URL);
  });

  it("rejects a URL that doesn't parse", function () {
    const { form } = new CreateSettingsForm().run();

    const error = form.save({ ...input, backendUrl: "127.0.0.1:8787" });

    assert.strictEqual(error, SettingsForm.BAD_URL);
  });

  it("saves nothing when the input is invalid", function () {
    const { form, settings } = new CreateSettingsForm().run();

    form.save({ ...input, backendUrl: "nope", defaultMode: "diff" });

    assert.strictEqual(settings.load().defaultMode, undefined);
  });

  it("keeps the secret when the field is empty", function () {
    const { form, settings } = new CreateSettingsForm().run();

    form.save(input);

    assert.strictEqual(settings.load().secret, "s3cret");
  });

  it("replaces the secret when a new one is typed", function () {
    const { form, settings } = new CreateSettingsForm().run();

    form.save({ ...input, secret: "  n3w  " });

    assert.strictEqual(settings.load().secret, "n3w");
  });

  it("saves the URL and the default mode", function () {
    const { form, settings } = new CreateSettingsForm().run();

    form.save({ ...input, backendUrl: " http://127.0.0.1:9000/ ", defaultMode: "diff" });

    assert.deepStrictEqual([settings.load().backendUrl, settings.load().defaultMode], ["http://127.0.0.1:9000", "diff"]);
  });

  it("saves the repository's mode", function () {
    const { form, repoSettings } = new CreateSettingsForm().run();

    form.save({ ...input, repoMode: "checkout" });

    assert.strictEqual(repoSettings.load().mode, "checkout");
  });

  it("saves the default model", function () {
    const { form, settings } = new CreateSettingsForm().run();

    form.save({ ...input, defaultModel: "local" });

    assert.strictEqual(settings.load().defaultModel, "local");
  });

  it("saves the repository's model", function () {
    const { form, repoSettings } = new CreateSettingsForm().run();

    form.save({ ...input, repoModel: "local" });

    assert.strictEqual(repoSettings.load().model, "local");
  });

  it("forgets the repository's model", function () {
    const { form, repoSettings } = new CreateSettingsForm().run();
    form.save({ ...input, repoModel: "local" });

    form.forgetRepo();

    assert.strictEqual(repoSettings.load().model, undefined);
  });

  it("asks the backend again after saving", function () {
    const { form, client } = new CreateSettingsForm().run();

    form.save(input);

    assert.strictEqual(client.repos.length, 1);
  });

  it("forgets the repository but keeps the global settings", function () {
    const { form, settings, repoSettings } = new CreateSettingsForm().run();
    form.save({ ...input, defaultMode: "diff", repoMode: "checkout" });

    form.forgetRepo();

    assert.deepStrictEqual([repoSettings.load(), settings.load().defaultMode], [{}, "diff"]);
  });

  it("clears the repository's cached code", async function () {
    const { form, cache } = new CreateSettingsForm().run();

    const text = await form.clearRepoCache();

    assert.deepStrictEqual([cache.cleared, text], [["spike/demo"], RepoCacheClearNote.DELETED]);
  });

  it("clears nothing outside a pull request", async function () {
    const settings = new SettingsStore(new ValueStore(), new AskModeGuard());
    const form = new CreateSettingsForm().outside(settings);

    assert.strictEqual(await form.clearRepoCache(), undefined);
  });
});
