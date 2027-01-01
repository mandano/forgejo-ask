import assert from "node:assert";
import { describe, it } from "node:test";
import QuestionSettler from "../../src/app/QuestionSettler";
import type QuestionDto from "../../src/app/QuestionDto";
import CreateCapabilities from "./CreateCapabilities";
import CreateThreadModes from "./CreateThreadModes";

describe("QuestionSettler", function () {
  const question: QuestionDto = { target: { filePath: "src/Greeter.ts", line: { side: "right", number: 2 } }, question: "Why?", history: [] };
  const answered = [
    { role: "user" as const, text: "Why?" },
    { role: "assistant" as const, text: "Because." },
  ];
  const capabilities = new CreateCapabilities();

  function settle(asked: QuestionDto, setup = new CreateThreadModes().run()): QuestionDto {
    return new QuestionSettler(setup.modes, setup.models).settle(asked);
  }

  it("settles no mode while nothing decides one", function () {
    assert.strictEqual(settle(question).mode, undefined);
  });

  it("settles the mode the settings decide", function () {
    const setup = new CreateThreadModes().run();
    setup.repoSettings.save({ mode: "diff" });

    assert.strictEqual(settle(question, setup).mode, "diff");
  });

  it("settles no model while nothing decides one", function () {
    assert.strictEqual(settle(question).model, undefined);
  });

  it("settles the model the settings decide", async function () {
    const setup = new CreateThreadModes().run();
    setup.client.reply = capabilities.withModels();
    await setup.capabilities.refresh();
    setup.repoSettings.save({ mode: "diff", model: "local" });

    assert.strictEqual(settle(question, setup).model, "local");
  });

  it("settles a model that can answer in the settled mode", async function () {
    const setup = new CreateThreadModes().run();
    setup.client.reply = capabilities.withModels();
    await setup.capabilities.refresh();
    setup.repoSettings.save({ mode: "checkout", model: "local" });

    assert.strictEqual(settle(question, setup).model, "opus");
  });

  it("keeps the model of a thread with an answer", async function () {
    const setup = new CreateThreadModes().run();
    setup.client.reply = capabilities.withModels();
    await setup.capabilities.refresh();
    setup.repoSettings.save({ model: "opus" });

    const settled = settle({ ...question, mode: "diff", model: "local", history: answered }, setup);

    assert.strictEqual(settled.model, "local");
  });

  it("sends the local clone with a new checkout session", async function () {
    const setup = new CreateThreadModes().run();
    const clone = capabilities.clone(CreateCapabilities.CLONE_A);
    setup.client.reply = capabilities.run({ localRepos: [clone] });
    await setup.capabilities.refresh();

    assert.strictEqual(settle(question, setup).localRepoId, CreateCapabilities.CLONE_A);
  });

  it("sends no local clone with a follow-up", async function () {
    const setup = new CreateThreadModes().run();
    const clone = capabilities.clone(CreateCapabilities.CLONE_A);
    setup.client.reply = capabilities.run({ localRepos: [clone] });
    await setup.capabilities.refresh();

    assert.strictEqual(settle({ ...question, mode: "checkout", sessionId: "s1" }, setup).localRepoId, undefined);
  });

  it("sends the local clone with a working-copy follow-up, so the backend can find the folder again", async function () {
    const setup = new CreateThreadModes().run();
    const clone = capabilities.clone(CreateCapabilities.CLONE_A);
    setup.client.reply = capabilities.run({ modes: ["diff", "checkout", "working-copy"], localRepos: [clone] });
    await setup.capabilities.refresh();

    assert.strictEqual(settle({ ...question, mode: "working-copy", sessionId: "s1" }, setup).localRepoId, CreateCapabilities.CLONE_A);
  });

  it("asks a new session to keep the repository's clone when the settings say so", function () {
    const setup = new CreateThreadModes().run();
    setup.repoSettings.save({ keepRepoCache: true });

    assert.strictEqual(settle(question, setup).keepRepoCache, true);
  });

  it("doesn't ask a follow-up to keep the clone", function () {
    const setup = new CreateThreadModes().run();
    setup.repoSettings.save({ keepRepoCache: true });

    assert.strictEqual(settle({ ...question, mode: "checkout", sessionId: "s1" }, setup).keepRepoCache, undefined);
  });

  it("doesn't ask to keep a clone without the setting", function () {
    assert.strictEqual(settle(question).keepRepoCache, undefined);
  });
});
