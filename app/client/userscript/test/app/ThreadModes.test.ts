import assert from "node:assert";
import { describe, it } from "node:test";
import CreateCapabilities from "./CreateCapabilities";
import CreateThreadModes from "./CreateThreadModes";

describe("ThreadModes", function () {
  const capabilities = new CreateCapabilities();

  it("keeps the clone of a checkout when the repository's setting says so", function () {
    const setup = new CreateThreadModes().run();
    setup.repoSettings.save({ keepRepoCache: true });

    assert.strictEqual(setup.modes.keepsRepoCache("checkout"), true);
  });

  it("keeps the clone without a mode, since the backend's default may be checkout", function () {
    const setup = new CreateThreadModes().run();
    setup.repoSettings.save({ keepRepoCache: true });

    assert.strictEqual(setup.modes.keepsRepoCache(undefined), true);
  });

  it("keeps no clone for the diff mode", function () {
    const setup = new CreateThreadModes().run();
    setup.repoSettings.save({ keepRepoCache: true });

    assert.strictEqual(setup.modes.keepsRepoCache("diff"), false);
  });

  it("keeps no clone without the repository's setting", function () {
    const { modes } = new CreateThreadModes().run();

    assert.strictEqual(modes.keepsRepoCache("checkout"), false);
  });

  it("offers nothing while the backend is unknown", function () {
    const { modes } = new CreateThreadModes().run();

    assert.deepStrictEqual(modes.offered(), []);
  });

  it("offers the backend's modes", async function () {
    const setup = new CreateThreadModes().run();
    setup.client.reply = capabilities.run({ modes: ["diff"], defaultMode: "diff" });
    await setup.capabilities.refresh();

    assert.deepStrictEqual(setup.modes.offered(), ["diff"]);
  });

  it("resolves with the repository's setting", function () {
    const setup = new CreateThreadModes().run();
    setup.repoSettings.save({ mode: "diff" });

    assert.strictEqual(setup.modes.modeFor(undefined), "diff");
  });

  it("resolves with the global setting", function () {
    const setup = new CreateThreadModes().run();
    setup.settings.save({ ...setup.settings.load(), defaultMode: "checkout" });

    assert.strictEqual(setup.modes.modeFor(undefined), "checkout");
  });

  it("resolves with the backend's default", async function () {
    const setup = new CreateThreadModes().run();
    setup.client.reply = capabilities.run({ defaultMode: "diff" });
    await setup.capabilities.refresh();

    assert.strictEqual(setup.modes.modeFor(undefined), "diff");
  });

  it("reports the global setting as chosen", function () {
    const setup = new CreateThreadModes().run();
    setup.settings.save({ ...setup.settings.load(), defaultMode: "diff" });

    assert.strictEqual(setup.modes.chosenFor(undefined), "diff");
  });

  it("reports nothing as chosen when the backend's default applies", async function () {
    const setup = new CreateThreadModes().run();
    setup.client.reply = capabilities.run();
    await setup.capabilities.refresh();

    assert.strictEqual(setup.modes.chosenFor(undefined), undefined);
  });

  it("chooses a local clone for a checkout", async function () {
    const setup = new CreateThreadModes().run();
    const clone = capabilities.clone(CreateCapabilities.CLONE_A);
    setup.client.reply = capabilities.run({ localRepos: [clone] });
    await setup.capabilities.refresh();

    assert.strictEqual(setup.modes.localRepoFor("checkout"), CreateCapabilities.CLONE_A);
  });

  it("chooses a local clone for the working-copy mode", async function () {
    const setup = new CreateThreadModes().run();
    const clone = capabilities.clone(CreateCapabilities.CLONE_A);
    setup.client.reply = capabilities.run({ localRepos: [clone] });
    await setup.capabilities.refresh();

    assert.strictEqual(setup.modes.localRepoFor("working-copy"), CreateCapabilities.CLONE_A);
  });

  it("chooses no local clone for the diff mode", async function () {
    const setup = new CreateThreadModes().run();
    const clone = capabilities.clone(CreateCapabilities.CLONE_A);
    setup.client.reply = capabilities.run({ localRepos: [clone] });
    await setup.capabilities.refresh();

    assert.strictEqual(setup.modes.localRepoFor("diff"), undefined);
  });

  it("uses the saved clone while the backend is unknown", function () {
    const setup = new CreateThreadModes().run();
    setup.repoSettings.save({ localRepoId: CreateCapabilities.CLONE_B });

    assert.strictEqual(setup.modes.localRepoFor("checkout"), CreateCapabilities.CLONE_B);
  });
});
