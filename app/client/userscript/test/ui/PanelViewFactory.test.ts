import assert from "node:assert";
import { describe, it } from "node:test";
import Clock from "@forgejo-ask/shared/test/Clock";
import SentRequests from "../../src/app/SentRequests";
import ThreadModeRule from "../../src/threads/ThreadModeRule";
import ThreadSession from "../../src/threads/ThreadSession";
import PageProfiles from "../../src/ui/PageProfiles";
import type PanelViewFactory from "../../src/ui/PanelViewFactory";
import CreateCapabilities from "../app/CreateCapabilities";
import CreateThreadModes from "../app/CreateThreadModes";
import CreateThread from "../threads/CreateThread";
import AskClient from "../backend/AskClient";
import CreatePanelViewFactory from "./CreatePanelViewFactory";

describe("PanelViewFactory", function () {
  const createFactory = new CreatePanelViewFactory();
  const factory = createFactory.run(new CreateThreadModes().run());
  const requests = new SentRequests();
  const target = { filePath: "src/Greeter.ts", line: { side: "right" as const, number: 3 } };
  const clock = new Clock(new Date("2026-12-13T10:00:00.000Z"));

  function session(): ThreadSession {
    const thread = new CreateThread().run();
    return new ThreadSession(thread, clock, new ThreadModeRule());
  }

  function emptySession(): ThreadSession {
    const thread = new CreateThread().run({ turns: [], sessionId: undefined, mode: undefined });
    return new ThreadSession(thread, clock, new ThreadModeRule());
  }

  async function factoryWithBackend(): Promise<PanelViewFactory> {
    const setup = new CreateThreadModes().run();
    setup.client.reply = new CreateCapabilities().run();
    await setup.capabilities.refresh();
    return createFactory.run(setup);
  }

  it("shows the thread's model", async function () {
    const setup = new CreateThreadModes().run();
    setup.client.reply = new CreateCapabilities().withModels();
    await setup.capabilities.refresh();
    const current = new ThreadSession(new CreateThread().run({ model: "local" }), clock, new ThreadModeRule());

    const view = createFactory.run(setup).create(target, current, "", requests);

    assert.strictEqual(view.model.label, "Qwen (local, nothing leaves this machine)");
  });

  it("offers the backend's modes before the first question", async function () {
    const withBackend = await factoryWithBackend();

    const view = withBackend.create(target, emptySession(), "", requests);

    assert.deepStrictEqual(view.mode.options, [
      { mode: "diff", label: "only the diff" },
      { mode: "checkout", label: "checkout" },
    ]);
  });

  it("selects the backend's default mode and names it as the default", async function () {
    const withBackend = await factoryWithBackend();

    const view = withBackend.create(target, emptySession(), "", requests);

    assert.deepStrictEqual([view.mode.selected, view.mode.label], ["checkout", "checkout (default)"]);
  });

  it("names the thread's mode without the default marker", async function () {
    const withBackend = await factoryWithBackend();

    const view = withBackend.create(target, session(), "", requests);

    assert.strictEqual(view.mode.label, "only the diff");
  });

  it("selects the picked mode", async function () {
    const withBackend = await factoryWithBackend();
    const current = emptySession();
    current.chooseMode("diff");

    const view = withBackend.create(target, current, "", requests);

    assert.strictEqual(view.mode.selected, "diff");
  });

  it("offers no modes once the thread has an answer", async function () {
    const withBackend = await factoryWithBackend();

    const view = withBackend.create(target, session(), "", requests);

    assert.deepStrictEqual(view.mode.options, []);
  });

  it("offers no modes while the first question is answered", async function () {
    const withBackend = await factoryWithBackend();
    const current = emptySession();
    current.start("Why?");

    const view = withBackend.create(target, current, "", requests);

    assert.deepStrictEqual(view.mode.options, []);
  });

  it("says the default is unknown while the backend is unknown", function () {
    const view = factory.create(target, emptySession(), "", requests);

    assert.deepStrictEqual([view.mode.options, view.mode.label], [[], "default (backend not reached)"]);
  });

  it("says the default is unknown because the backend rejected the secret", async function () {
    const setup = new CreateThreadModes().run();
    setup.client.reply = "secret-rejected";
    await setup.capabilities.refresh();

    const view = createFactory.run(setup).create(target, emptySession(), "", requests);

    assert.strictEqual(view.mode.label, "default (secret rejected)");
  });

  it("shows the stored turns when idle", function () {
    const current = session();

    const view = factory.create(target, current, "", requests);

    assert.deepStrictEqual(view.turns, current.thread.turns);
  });

  it("shows a thinking placeholder before the first delta", function () {
    const current = session();
    current.start("And?");

    const view = factory.create(target, current, "", requests);

    assert.deepStrictEqual(view.turns.slice(-2), [
      { role: "user", text: "And?" },
      { role: "assistant", text: "Thinking…" },
    ]);
  });

  it("shows the partial answer", function () {
    const current = session();
    current.start("And?");
    current.append("So");

    const view = factory.create(target, current, "", requests);

    assert.deepStrictEqual(view.turns.at(-1), { role: "assistant", text: "So" });
  });

  it("is busy while answering", function () {
    const current = session();
    current.start("And?");

    assert.strictEqual(factory.create(target, current, "", requests).busy, true);
  });

  it("can promote a line thread with an answer", function () {
    assert.strictEqual(factory.create(target, session(), "", requests).canPromote, true);
  });

  it("can't promote a file thread", function () {
    assert.strictEqual(factory.create({ filePath: "src/Greeter.ts" }, session(), "", requests).canPromote, false);
  });

  it("can't promote an orphaned thread", function () {
    assert.strictEqual(factory.create({ ...target, orphaned: true }, session(), "", requests).canPromote, false);
  });

  it("can't promote a line thread on a commit page", function () {
    const commitFactory = createFactory.run(new CreateThreadModes().run(), PageProfiles.COMMIT);

    assert.strictEqual(commitFactory.create(target, session(), "", requests).canPromote, false);
  });

  it("titles a whole-commit thread on a commit page", function () {
    const commitFactory = createFactory.run(new CreateThreadModes().run(), PageProfiles.COMMIT);

    assert.strictEqual(commitFactory.create({}, session(), "", requests).title, "Whole commit");
  });

  it("can't promote a PR thread", function () {
    assert.strictEqual(factory.create({}, session(), "", requests).canPromote, false);
  });

  it("can't promote before the first answer", function () {
    const empty = new ThreadSession(new CreateThread().run({ turns: [] }), clock, new ThreadModeRule());

    assert.strictEqual(factory.create(target, empty, "", requests).canPromote, false);
  });

  it("titles the view with the target", function () {
    assert.strictEqual(factory.create(target, session(), "", requests).title, "src/Greeter.ts · line 3 (new)");
  });

  it("shows the tool calls of the running answer", function () {
    const current = session();
    current.start("And?");
    current.addTool({ name: "Read", target: "a.ts" });

    const view = factory.create(target, current, "", requests);

    assert.deepStrictEqual(view.turns.at(-1), { role: "assistant", text: "Thinking…", tools: [{ name: "Read", target: "a.ts" }] });
  });

  it("attaches the request of the running question", function () {
    const current = session();
    const sent = new SentRequests();
    sent.record(current.thread.turns.length, AskClient.SENT);
    current.start("And?");

    const view = factory.create(target, current, "", sent);

    assert.deepStrictEqual(view.turns.at(-2), { role: "user", text: "And?", request: AskClient.SENT });
  });

  it("leaves the stored turn without the request", function () {
    const current = session();
    const sent = new SentRequests();
    sent.record(0, AskClient.SENT);

    factory.create(target, current, "", sent);

    assert.strictEqual("request" in (current.thread.turns[0] ?? {}), false);
  });
});
