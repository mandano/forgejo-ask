import assert from "node:assert";
import { describe, it } from "node:test";
import Clock from "@forgejo-ask/shared/test/Clock";
import ThreadModeRule from "../../src/threads/ThreadModeRule";
import ThreadSession from "../../src/threads/ThreadSession";
import type ThreadDto from "../../src/threads/ThreadDto";
import type ModelViewFactory from "../../src/ui/ModelViewFactory";
import CreateCapabilities from "../app/CreateCapabilities";
import CreateThreadModes from "../app/CreateThreadModes";
import CreateThread from "../threads/CreateThread";
import CreateModelViewFactory from "./CreateModelViewFactory";

describe("ModelViewFactory", function () {
  const clock = new Clock(new Date("2026-12-13T10:00:00.000Z"));
  const createCapabilities = new CreateCapabilities();
  const createThread = new CreateThread();
  const createFactory = new CreateModelViewFactory();
  const emptyThread: Partial<ThreadDto> = { turns: [], sessionId: undefined, mode: undefined };

  function sessionOf(thread: ThreadDto): ThreadSession {
    return new ThreadSession(thread, clock, new ThreadModeRule());
  }

  async function factoryWith(capabilities = createCapabilities.withModels()): Promise<ModelViewFactory> {
    const setup = new CreateThreadModes().run();
    setup.client.reply = capabilities;
    await setup.capabilities.refresh();
    return createFactory.run(setup);
  }

  it("offers the models that can answer in the thread's mode", async function () {
    const factory = await factoryWith();
    const current = sessionOf(createThread.run({ ...emptyThread, mode: "diff" }));

    const view = factory.create(current);

    assert.deepStrictEqual(view.options, [
      { id: "opus", label: "Opus (Anthropic API)" },
      { id: "local", label: "Qwen (local, nothing leaves this machine)" },
    ]);
  });

  it("offers only Claude models for an agent mode", async function () {
    const factory = await factoryWith();
    const current = sessionOf(createThread.run({ ...emptyThread, mode: "checkout" }));

    const view = factory.create(current);

    assert.deepStrictEqual(view.options, [{ id: "opus", label: "Opus (Anthropic API)" }]);
  });

  it("selects the picked model", async function () {
    const factory = await factoryWith();
    const current = sessionOf(createThread.run({ ...emptyThread, mode: "diff" }));
    current.chooseModel("local");

    const view = factory.create(current);

    assert.deepStrictEqual([view.selected, view.label], ["local", "Qwen (local, nothing leaves this machine)"]);
  });

  it("selects the backend's default when nothing is picked", async function () {
    const factory = await factoryWith();
    const current = sessionOf(createThread.run(emptyThread));

    assert.strictEqual(factory.create(current).selected, "opus");
  });

  it("offers no models once the thread has an answer", async function () {
    const factory = await factoryWith();
    const current = sessionOf(createThread.run({ mode: "diff", model: "local" }));

    const view = factory.create(current);

    assert.deepStrictEqual([view.options, view.label], [[], "Qwen (local, nothing leaves this machine)"]);
  });

  it("names the backend's default for an older thread without model", async function () {
    const factory = await factoryWith();
    const current = sessionOf(createThread.run({ mode: "diff" }));

    assert.strictEqual(factory.create(current).label, "Opus (Anthropic API, default)");
  });

  it("names a model the backend no longer offers by its id", async function () {
    const factory = await factoryWith();
    const current = sessionOf(createThread.run({ mode: "diff", model: "gpt" }));

    assert.strictEqual(factory.create(current).label, "gpt (not offered by the backend)");
  });

  it("says the backend decides when it can't choose models", async function () {
    const factory = await factoryWith(createCapabilities.run());
    const current = sessionOf(createThread.run(emptyThread));

    const view = factory.create(current);

    assert.deepStrictEqual([view.options, view.label], [[], "set by the backend"]);
  });

  it("says the default is unknown while the backend is unknown", function () {
    const factory = createFactory.run(new CreateThreadModes().run());
    const current = sessionOf(createThread.run(emptyThread));

    const view = factory.create(current);

    assert.deepStrictEqual([view.options, view.label], [[], "default (backend not reached)"]);
  });

  it("says the default is unknown because the backend rejected the secret", async function () {
    const setup = new CreateThreadModes().run();
    setup.client.reply = "secret-rejected";
    await setup.capabilities.refresh();
    const factory = createFactory.run(setup);
    const current = sessionOf(createThread.run(emptyThread));

    const view = factory.create(current);

    assert.strictEqual(view.label, "default (secret rejected)");
  });
});
