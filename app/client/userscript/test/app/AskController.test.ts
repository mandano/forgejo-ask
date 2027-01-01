import assert from "node:assert";
import { describe, it } from "node:test";
import { parseHTML } from "linkedom";
import AskClient from "../backend/AskClient";
import WebStorage from "../storage/WebStorage";
import type Panel from "../ui/Panel";
import CreateAskController from "./CreateAskController";
import CreateCapabilities from "./CreateCapabilities";

describe("AskController", function () {
  const createController = new CreateAskController();
  const target = { filePath: "src/Greeter.ts", line: { side: "right" as const, number: 2 } };
  const KEY = "forgejo-ask:spike/demo:1:src/Greeter.ts:right2";
  const { document } = parseHTML("<table><tr><td>x</td></tr></table>");
  const anchor = document.querySelector("td");
  if (anchor === null) {
    throw new Error("fixture should have a cell");
  }

  async function settle(): Promise<void> {
    await new Promise<void>((resolve) => setImmediate(resolve));
  }

  const answer = [{ type: "delta" as const, text: "Be" }, { type: "delta" as const, text: "cause." }, { type: "done" as const }];

  it("opens the panel at the clicked line", function () {
    const { controller, panel } = createController.run(new AskClient([]));

    controller.onAsk(target, anchor);

    assert.deepStrictEqual([panel.visible, panel.anchors, panel.lastView().title], [true, [anchor], "src/Greeter.ts · line 2 (new)"]);
  });

  it("sends the question with the line's context", async function () {
    const client = new AskClient(answer);
    const { controller } = createController.run(client);
    controller.onAsk(target, anchor);

    controller.onSend("Why?");
    await settle();

    const request = client.requests[0];
    if (request === undefined) {
      assert.fail("the backend should have been asked");
    }
    assert.deepStrictEqual([request.question, request.line, request.history], ["Why?", target.line, []]);
  });

  it("stores the thread once answered", async function () {
    const { controller, storage } = createController.run(new AskClient(answer));
    controller.onAsk(target, anchor);

    controller.onSend("Why?");
    await settle();

    const stored = storage.getItem(KEY);
    if (stored === null) {
      assert.fail("the thread should be stored");
    }
    assert.deepStrictEqual(JSON.parse(stored).turns, [
      { role: "user", text: "Why?" },
      { role: "assistant", text: "Because." },
    ]);
  });

  it("refreshes the indicators after an answer", async function () {
    const { controller, indicators } = createController.run(new AskClient(answer));
    controller.onAsk(target, anchor);

    controller.onSend("Why?");
    await settle();

    assert.strictEqual(indicators.refreshes, 1);
  });

  it("sends earlier turns as history on a follow-up", async function () {
    const client = new AskClient(answer);
    const { controller } = createController.run(client);
    controller.onAsk(target, anchor);
    controller.onSend("Why?");
    await settle();

    controller.onSend("And then?");
    await settle();

    const followUp = client.requests[1];
    if (followUp === undefined) {
      assert.fail("the follow-up should have been sent");
    }
    assert.deepStrictEqual(followUp.history, [
      { role: "user", text: "Why?" },
      { role: "assistant", text: "Because." },
    ]);
  });

  it("shows a stored thread after a reload", async function () {
    const storage = new WebStorage();
    const first = createController.run(new AskClient(answer), storage);
    first.controller.onAsk(target, anchor);
    first.controller.onSend("Why?");
    await settle();

    const reloaded = createController.run(new AskClient([]), storage);
    reloaded.controller.onAsk(target, anchor);

    assert.strictEqual(reloaded.panel.lastView().turns.length, 2);
  });

  it("stores nothing and restores the question on an error", async function () {
    const { controller, panel, storage } = createController.run(new AskClient([{ type: "error", message: "rate limited" }]));
    controller.onAsk(target, anchor);

    controller.onSend("Why?");
    await settle();

    assert.deepStrictEqual([storage.length, panel.input, panel.lastView().status], [0, "Why?", "rate limited"]);
  });

  it("deletes the thread on resolve", async function () {
    const { controller, panel, storage } = createController.run(new AskClient(answer));
    controller.onAsk(target, anchor);
    controller.onSend("Why?");
    await settle();

    controller.onResolve();

    assert.deepStrictEqual([storage.length, panel.visible], [0, false]);
  });

  it("clears the panel's text on resolve", async function () {
    const { controller, panel } = createController.run(new AskClient(answer));
    controller.onAsk(target, anchor);
    controller.onSend("Why?");
    await settle();

    controller.onResolve();

    assert.strictEqual(panel.cleared, 1);
  });

  it("doesn't clear the panel when it is only closed", async function () {
    const { controller, panel } = createController.run(new AskClient(answer));
    controller.onAsk(target, anchor);
    controller.onSend("Why?");
    await settle();

    controller.onClose();

    assert.strictEqual(panel.cleared, 0);
  });

  it("aborts and drops an answer still arriving on resolve", async function () {
    const client = new AskClient(answer, true);
    const { controller, storage } = createController.run(client);
    controller.onAsk(target, anchor);
    controller.onSend("Why?");
    await settle();

    controller.onResolve();
    client.release();
    await settle();

    assert.deepStrictEqual([client.signals[0]?.aborted, storage.length], [true, 0]);
  });

  describe("when the open threads popup removed threads", function () {
    it("closes and clears the panel showing one of them", async function () {
      const { controller, panel, storage } = createController.run(new AskClient(answer));
      controller.onAsk(target, anchor);
      controller.onSend("Why?");
      await settle();
      storage.removeItem(KEY);

      controller.onThreadsRemoved([KEY]);

      assert.deepStrictEqual([panel.visible, panel.cleared], [false, 1]);
    });

    it("keeps the panel showing another thread", async function () {
      const { controller, panel } = createController.run(new AskClient(answer));
      controller.onAsk(target, anchor);
      controller.onSend("Why?");
      await settle();

      controller.onThreadsRemoved(["forgejo-ask:spike/demo:1:src/Other.ts:file"]);

      assert.deepStrictEqual([panel.visible, panel.cleared], [true, 0]);
    });

    it("refreshes the indicators", function () {
      const { controller, indicators } = createController.run(new AskClient([]));

      controller.onThreadsRemoved([KEY]);

      assert.strictEqual(indicators.refreshes, 1);
    });

    it("aborts and drops an answer still arriving", async function () {
      const client = new AskClient(answer, true);
      const { controller, storage } = createController.run(client);
      controller.onAsk(target, anchor);
      controller.onSend("Why?");
      await settle();

      controller.onThreadsRemoved([KEY]);
      client.release();
      await settle();

      assert.deepStrictEqual([client.signals[0]?.aborted, storage.length], [true, 0]);
    });

    it("leaves the backend sessions to the popup", async function () {
      const { controller, resolves } = createController.run(new AskClient(answer));
      controller.onAsk(target, anchor);
      controller.onSend("Why?");
      await settle();

      controller.onThreadsRemoved([KEY]);

      assert.deepStrictEqual(resolves.added, []);
    });
  });

  it("keeps streaming into storage after close", async function () {
    const client = new AskClient(answer, true);
    const { controller, storage } = createController.run(client);
    controller.onAsk(target, anchor);
    controller.onSend("Why?");
    await settle();

    controller.onClose();
    client.release();
    await settle();

    assert.strictEqual(storage.length, 1);
  });

  it("aborts a running answer when another thread opens", async function () {
    const client = new AskClient(answer, true);
    const { controller, storage } = createController.run(client);
    controller.onAsk(target, anchor);
    controller.onSend("Why?");
    await settle();

    controller.onAsk({ filePath: "src/config.json" }, anchor);
    client.release();
    await settle();

    assert.deepStrictEqual([client.signals[0]?.aborted, storage.length], [true, 0]);
  });

  it("keeps a running answer when its own thread is reopened", async function () {
    const client = new AskClient(answer, true);
    const { controller, storage } = createController.run(client);
    controller.onAsk(target, anchor);
    controller.onSend("Why?");
    await settle();
    controller.onClose();

    controller.onAsk(target, anchor);
    client.release();
    await settle();

    assert.strictEqual(storage.length, 1);
  });

  describe("with the backend's modes", function () {
    it("shows the modes once they arrive", async function () {
      const { controller, panel, capabilities, capabilitiesClient } = createController.run(new AskClient([]));
      controller.onAsk(target, anchor);
      capabilitiesClient.reply = new CreateCapabilities().run();

      await capabilities.refresh();

      assert.strictEqual(panel.lastView().mode.options.length, 2);
    });

    it("shows the picked mode", async function () {
      const { controller, panel, capabilities, capabilitiesClient } = createController.run(new AskClient([]));
      capabilitiesClient.reply = new CreateCapabilities().run();
      await capabilities.refresh();
      controller.onAsk(target, anchor);

      controller.onModeChange("diff");

      assert.strictEqual(panel.lastView().mode.selected, "diff");
    });

    it("sends the picked mode with the first question", async function () {
      const client = new AskClient(answer);
      const { controller, capabilities, capabilitiesClient } = createController.run(client);
      capabilitiesClient.reply = new CreateCapabilities().run();
      await capabilities.refresh();
      controller.onAsk(target, anchor);
      controller.onModeChange("diff");

      controller.onSend("Why?");
      await settle();

      const first = client.requests[0];
      if (first === undefined) {
        assert.fail("the question should have been sent");
      }
      assert.strictEqual(first.mode, "diff");
    });

    it("sends the backend's default with the first question", async function () {
      const client = new AskClient(answer);
      const { controller, capabilities, capabilitiesClient } = createController.run(client);
      capabilitiesClient.reply = new CreateCapabilities().run();
      await capabilities.refresh();
      controller.onAsk(target, anchor);

      controller.onSend("Why?");
      await settle();

      const first = client.requests[0];
      if (first === undefined) {
        assert.fail("the question should have been sent");
      }
      assert.strictEqual(first.mode, "checkout");
    });

    it("stores the picked mode with the thread", async function () {
      const { controller, storage } = createController.run(new AskClient(answer));
      controller.onAsk(target, anchor);
      controller.onModeChange("checkout");

      controller.onSend("Why?");
      await settle();

      const stored = storage.getItem(KEY);
      if (stored === null) {
        assert.fail("the thread should be stored");
      }
      assert.strictEqual(JSON.parse(stored).mode, "checkout");
    });

    it("ignores a mode change without an open thread", function () {
      const { controller, panel } = createController.run(new AskClient([]));

      controller.onModeChange("diff");

      assert.strictEqual(panel.views.length, 0);
    });
  });

  describe("with the backend's models", function () {
    it("shows the picked model", async function () {
      const { controller, panel, capabilities, capabilitiesClient } = createController.run(new AskClient([]));
      capabilitiesClient.reply = new CreateCapabilities().withModels();
      await capabilities.refresh();
      controller.onAsk(target, anchor);
      controller.onModeChange("diff");

      controller.onModelChange("local");

      assert.strictEqual(panel.lastView().model.selected, "local");
    });

    it("sends the picked model with the first question", async function () {
      const client = new AskClient(answer);
      const { controller, capabilities, capabilitiesClient } = createController.run(client);
      capabilitiesClient.reply = new CreateCapabilities().withModels();
      await capabilities.refresh();
      controller.onAsk(target, anchor);
      controller.onModeChange("diff");
      controller.onModelChange("local");

      controller.onSend("Why?");
      await settle();

      const first = client.requests[0];
      if (first === undefined) {
        assert.fail("the question should have been sent");
      }
      assert.strictEqual(first.model, "local");
    });

    it("stores the model the settings chose with a diff thread", async function () {
      const { controller, storage, capabilities, capabilitiesClient, repoSettings } = createController.run(new AskClient(answer));
      capabilitiesClient.reply = new CreateCapabilities().withModels();
      await capabilities.refresh();
      repoSettings.save({ mode: "diff", model: "local" });
      controller.onAsk(target, anchor);

      controller.onSend("Why?");
      await settle();

      const stored = storage.getItem(KEY);
      if (stored === null) {
        assert.fail("the thread should be stored");
      }
      assert.strictEqual(JSON.parse(stored).model, "local");
    });

    it("keeps the thread's model for a follow-up after the setting changed", async function () {
      const client = new AskClient(answer);
      const { controller, capabilities, capabilitiesClient, repoSettings } = createController.run(client);
      capabilitiesClient.reply = new CreateCapabilities().withModels();
      await capabilities.refresh();
      repoSettings.save({ mode: "diff", model: "local" });
      controller.onAsk(target, anchor);
      controller.onSend("Why?");
      await settle();
      repoSettings.save({ mode: "diff", model: "opus" });

      controller.onSend("And?");
      await settle();

      const followUp = client.requests[1];
      if (followUp === undefined) {
        assert.fail("the follow-up should have been sent");
      }
      assert.strictEqual(followUp.model, "local");
    });

    it("stores the model the backend announced with the session", async function () {
      const announced = [{ type: "session" as const, sessionId: "s1", mode: "checkout" as const, model: "opus" }, ...answer];
      const { controller, storage } = createController.run(new AskClient(announced));
      controller.onAsk(target, anchor);

      controller.onSend("Why?");
      await settle();

      const stored = storage.getItem(KEY);
      if (stored === null) {
        assert.fail("the thread should be stored");
      }
      assert.strictEqual(JSON.parse(stored).model, "opus");
    });

    it("ignores a model change without an open thread", function () {
      const { controller, panel } = createController.run(new AskClient([]));

      controller.onModelChange("local");

      assert.strictEqual(panel.views.length, 0);
    });
  });

  describe("with an agent session", function () {
    const sessionAnswer = [{ type: "session" as const, sessionId: "s1" }, ...answer];

    it("stores the session id with the thread", async function () {
      const { controller, storage } = createController.run(new AskClient(sessionAnswer));
      controller.onAsk(target, anchor);

      controller.onSend("Why?");
      await settle();

      const stored = storage.getItem(KEY);
      if (stored === null) {
        assert.fail("the thread should be stored");
      }
      assert.strictEqual(JSON.parse(stored).sessionId, "s1");
    });

    it("stores the mode the backend announced with the session", async function () {
      const announced = [{ type: "session" as const, sessionId: "s1", mode: "working-copy" as const }, ...answer];
      const { controller, storage } = createController.run(new AskClient(announced));
      controller.onAsk(target, anchor);

      controller.onSend("Why?");
      await settle();

      const stored = storage.getItem(KEY);
      if (stored === null) {
        assert.fail("the thread should be stored");
      }
      assert.strictEqual(JSON.parse(stored).mode, "working-copy");
    });

    it("sends the session id with a follow-up", async function () {
      const client = new AskClient(sessionAnswer);
      const { controller } = createController.run(client);
      controller.onAsk(target, anchor);
      controller.onSend("Why?");
      await settle();

      controller.onSend("And then?");
      await settle();

      const followUp = client.requests[1];
      if (followUp === undefined) {
        assert.fail("the follow-up should have been sent");
      }
      assert.strictEqual(followUp.sessionId, "s1");
    });

    it("sends no mode with a first question while nothing decides one", async function () {
      const client = new AskClient(sessionAnswer);
      const { controller } = createController.run(client);
      controller.onAsk(target, anchor);

      controller.onSend("Why?");
      await settle();

      const first = client.requests[0];
      if (first === undefined) {
        assert.fail("the question should have been sent");
      }
      assert.strictEqual(first.mode, undefined);
    });

    it("sends the thread's mode with a follow-up", async function () {
      const client = new AskClient(sessionAnswer);
      const { controller } = createController.run(client);
      controller.onAsk(target, anchor);
      controller.onSend("Why?");
      await settle();

      controller.onSend("And then?");
      await settle();

      const followUp = client.requests[1];
      if (followUp === undefined) {
        assert.fail("the follow-up should have been sent");
      }
      assert.strictEqual(followUp.mode, "checkout");
    });

    it("hands the session to the backend cleanup on resolve", async function () {
      const { controller, resolves } = createController.run(new AskClient(sessionAnswer));
      controller.onAsk(target, anchor);
      controller.onSend("Why?");
      await settle();

      controller.onResolve();

      assert.deepStrictEqual(resolves.added, ["s1"]);
    });

    it("cleans up the session of an answer still arriving on resolve", async function () {
      const client = new AskClient([{ type: "session", sessionId: "s1" }]);
      const { controller, resolves } = createController.run(client);
      controller.onAsk(target, anchor);
      controller.onSend("Why?");
      await settle();

      controller.onResolve();

      assert.deepStrictEqual(resolves.added, ["s1"]);
    });

    it("needs no backend cleanup for a thread without session", async function () {
      const { controller, resolves } = createController.run(new AskClient(answer));
      controller.onAsk(target, anchor);
      controller.onSend("Why?");
      await settle();

      controller.onResolve();

      assert.deepStrictEqual(resolves.added, []);
    });
  });

  it("exposes the thread shown in the panel", function () {
    const { controller } = createController.run(new AskClient([]));

    controller.onAsk(target, anchor);

    assert.deepStrictEqual(controller.openThread?.target, target);
  });

  it("shows a status for the open thread", function () {
    const { controller, panel } = createController.run(new AskClient([]));
    controller.onAsk(target, anchor);
    const open = controller.openThread;
    if (open === undefined) {
      assert.fail("a thread should be open");
    }

    controller.showStatus(open, "No comment button.");

    assert.strictEqual(panel.lastView().status, "No comment button.");
  });

  it("ignores a status for a thread that is no longer open", function () {
    const { controller, panel } = createController.run(new AskClient([]));
    controller.onAsk(target, anchor);
    const first = controller.openThread;
    if (first === undefined) {
      assert.fail("a thread should be open");
    }
    controller.onAsk({ filePath: "src/config.json" }, anchor);

    controller.showStatus(first, "No comment button.");

    assert.strictEqual(panel.lastView().status, "");
  });

  it("ignores a second question while answering", async function () {
    const client = new AskClient(answer, true);
    const { controller } = createController.run(client);
    controller.onAsk(target, anchor);
    controller.onSend("Why?");
    await settle();

    controller.onSend("Again?");

    assert.strictEqual(client.requests.length, 1);
  });

  describe("asking again for the open thread", function () {
    it("hides the panel", function () {
      const { controller, panel } = createController.run(new AskClient([]));
      controller.onAsk(target, anchor);

      controller.onAsk(target, anchor);

      assert.strictEqual(panel.visible, false);
    });

    it("keeps the thread open", function () {
      const { controller } = createController.run(new AskClient([]));
      controller.onAsk(target, anchor);

      controller.onAsk(target, anchor);

      const open = controller.openThread;
      if (open === undefined) {
        assert.fail("the thread should stay open");
      }
      assert.deepStrictEqual(open.target, target);
    });

    it("shows the panel again on the next ask", function () {
      const { controller, panel } = createController.run(new AskClient([]));
      controller.onAsk(target, anchor);
      controller.onAsk(target, anchor);

      controller.onAsk(target, anchor);

      assert.strictEqual(panel.visible, true);
    });

    it("expands a minimized panel instead of hiding it", function () {
      const { controller, panel } = createController.run(new AskClient([]));
      controller.onAsk(target, anchor);
      panel.minimized = true;

      controller.onAsk(target, anchor);

      assert.strictEqual(panel.isExpanded(), true);
    });

    it("hides the panel from the thread badge too", function () {
      const { controller, panel } = createController.run(new AskClient([]));
      controller.onAsk(target, anchor);

      controller.onOpenThread(target);

      assert.strictEqual(panel.visible, false);
    });

    it("switches to another line's thread instead of hiding", function () {
      const { controller, panel } = createController.run(new AskClient([]));
      controller.onAsk(target, anchor);

      controller.onAsk({ filePath: "src/config.json" }, anchor);

      const open = controller.openThread;
      if (open === undefined) {
        assert.fail("a thread should be open");
      }
      assert.deepStrictEqual([panel.visible, open.target], [true, { filePath: "src/config.json" }]);
    });
  });

  it("shows a tool call while the answer runs", async function () {
    const call = { name: "Read" as const, target: "a.ts" };
    const { controller, panel } = createController.run(new AskClient([{ type: "tool", call }]));
    controller.onAsk(target, anchor);

    controller.onSend("Why?");
    await settle();

    const turn = panel.lastView().turns.at(-1);
    if (turn === undefined) {
      assert.fail("the running answer should be shown");
    }
    assert.deepStrictEqual(turn.tools, [call]);
  });

  describe("Show request", function () {
    function requests(panel: Panel): unknown[] {
      return panel.lastView().turns.map((turn) => turn.request);
    }

    it("shows the request while the answer runs", async function () {
      const { controller, panel } = createController.run(new AskClient([]));
      controller.onAsk(target, anchor);

      controller.onSend("Why?");
      await settle();

      assert.deepStrictEqual(requests(panel), [AskClient.SENT, undefined]);
    });

    it("keeps the request once the question is answered", async function () {
      const { controller, panel } = createController.run(new AskClient(answer));
      controller.onAsk(target, anchor);

      controller.onSend("Why?");
      await settle();

      assert.deepStrictEqual(requests(panel), [AskClient.SENT, undefined]);
    });

    it("shows one for each question", async function () {
      const { controller, panel } = createController.run(new AskClient(answer));
      controller.onAsk(target, anchor);
      controller.onSend("Why?");
      await settle();

      controller.onSend("And?");
      await settle();

      assert.deepStrictEqual(requests(panel), [AskClient.SENT, undefined, AskClient.SENT, undefined]);
    });

    it("forgets the request of a failed question", async function () {
      const { controller } = createController.run(new AskClient([{ type: "error", message: "rate limited" }]));
      controller.onAsk(target, anchor);

      controller.onSend("Why?");
      await settle();

      const open = controller.openThread;
      if (open === undefined) {
        assert.fail("a thread should be open");
      }
      assert.strictEqual(open.requests.at(0), undefined);
    });

    it("forgets the requests when the panel is closed", async function () {
      const { controller, panel } = createController.run(new AskClient(answer));
      controller.onAsk(target, anchor);
      controller.onSend("Why?");
      await settle();

      controller.onClose();

      assert.deepStrictEqual(requests(panel), [undefined, undefined]);
    });
  });
});
