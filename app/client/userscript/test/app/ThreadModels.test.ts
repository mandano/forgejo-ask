import assert from "node:assert";
import { describe, it } from "node:test";
import CreateCapabilities from "./CreateCapabilities";
import CreateThreadModes from "./CreateThreadModes";

describe("ThreadModels", function () {
  const createCapabilities = new CreateCapabilities();

  it("offers nothing while the backend is unknown", function () {
    const { models } = new CreateThreadModes().run();

    assert.deepStrictEqual(models.offered("diff"), []);
  });

  it("offers the models that can answer in the mode", async function () {
    const setup = new CreateThreadModes().run();
    setup.client.reply = createCapabilities.withModels();
    await setup.capabilities.refresh();

    assert.deepStrictEqual(setup.models.offered("checkout"), [CreateCapabilities.OPUS]);
  });

  it("offers the models of the backend's default mode without a mode", async function () {
    const setup = new CreateThreadModes().run();
    setup.client.reply = createCapabilities.withModels({ defaultMode: "diff" });
    await setup.capabilities.refresh();

    assert.deepStrictEqual(setup.models.offered(undefined), [CreateCapabilities.OPUS, CreateCapabilities.LOCAL]);
  });

  it("keeps the model of a thread with an answer", async function () {
    const setup = new CreateThreadModes().run();
    setup.client.reply = createCapabilities.withModels();
    await setup.capabilities.refresh();
    setup.repoSettings.save({ model: "opus" });

    assert.strictEqual(setup.models.modelFor("local", true, "diff"), "local");
  });

  it("leaves an older thread with an answer to the backend's default", async function () {
    const setup = new CreateThreadModes().run();
    setup.client.reply = createCapabilities.withModels();
    await setup.capabilities.refresh();
    setup.repoSettings.save({ model: "local" });

    assert.strictEqual(setup.models.modelFor(undefined, true, "diff"), undefined);
  });

  it("takes the thread's pick before the settings", async function () {
    const setup = new CreateThreadModes().run();
    setup.client.reply = createCapabilities.withModels();
    await setup.capabilities.refresh();
    setup.repoSettings.save({ model: "opus" });

    assert.strictEqual(setup.models.modelFor("local", false, "diff"), "local");
  });

  it("takes the repository's model before the global one", async function () {
    const setup = new CreateThreadModes().run();
    setup.client.reply = createCapabilities.withModels();
    await setup.capabilities.refresh();
    setup.settings.save({ backendUrl: "http://127.0.0.1:8787", secret: "", defaultModel: "opus" });
    setup.repoSettings.save({ model: "local" });

    assert.strictEqual(setup.models.modelFor(undefined, false, "diff"), "local");
  });

  it("skips a setting that can't answer in the mode", async function () {
    const setup = new CreateThreadModes().run();
    setup.client.reply = createCapabilities.withModels();
    await setup.capabilities.refresh();
    setup.repoSettings.save({ model: "local" });

    assert.strictEqual(setup.models.modelFor(undefined, false, "checkout"), "opus");
  });

  it("finds the backend's entry of a model", async function () {
    const setup = new CreateThreadModes().run();
    setup.client.reply = createCapabilities.withModels();
    await setup.capabilities.refresh();

    assert.deepStrictEqual(setup.models.find("local"), CreateCapabilities.LOCAL);
  });

  it("finds no entry while the backend is unknown", function () {
    const { models } = new CreateThreadModes().run();

    assert.strictEqual(models.find("local"), undefined);
  });

  it("names the backend's default model", async function () {
    const setup = new CreateThreadModes().run();
    setup.client.reply = createCapabilities.withModels();
    await setup.capabilities.refresh();

    assert.strictEqual(setup.models.defaultModel, "opus");
  });

  it("knows whether the backend answered", async function () {
    const setup = new CreateThreadModes().run();
    const before = setup.models.isKnown;
    setup.client.reply = createCapabilities.run();
    await setup.capabilities.refresh();

    assert.deepStrictEqual([before, setup.models.isKnown], [false, true]);
  });
});
