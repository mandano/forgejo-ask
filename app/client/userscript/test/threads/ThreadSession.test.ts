import assert from "node:assert";
import { describe, it } from "node:test";
import Clock from "@forgejo-ask/shared/test/Clock";
import ThreadModeRule from "../../src/threads/ThreadModeRule";
import ThreadSession from "../../src/threads/ThreadSession";
import CreateThread from "./CreateThread";

describe("ThreadSession", function () {
  const clock = new Clock(new Date("2026-12-14T08:00:00.000Z"));
  const createThread = new CreateThread();

  function session(): ThreadSession {
    const thread = createThread.run({ turns: [] });
    return new ThreadSession(thread, clock, new ThreadModeRule());
  }

  it("is busy while a question is answered", function () {
    const current = session();

    current.start("Why?");

    assert.strictEqual(current.isBusy, true);
  });

  it("collects the answer deltas", function () {
    const current = session();
    current.start("Why?");

    current.append("Be");
    current.append("cause.");

    assert.strictEqual(current.pendingAnswer, "Because.");
  });

  it("commits question and answer on completion", function () {
    const current = session();
    current.start("Why?");
    current.append("Because.");

    const thread = current.complete();

    assert.deepStrictEqual(thread.turns, [
      { role: "user", text: "Why?" },
      { role: "assistant", text: "Because." },
    ]);
  });

  it("stamps the completion time", function () {
    const current = session();
    current.start("Why?");

    const thread = current.complete();

    assert.strictEqual(thread.updatedAt, "2026-12-14T08:00:00.000Z");
  });

  it("is idle after completion", function () {
    const current = session();
    current.start("Why?");

    current.complete();

    assert.strictEqual(current.isBusy, false);
  });

  it("refuses a second question while busy", function () {
    const current = session();
    current.start("Why?");

    assert.throws(function () {
      current.start("And?");
    });
  });

  it("returns the question on failure", function () {
    const current = session();
    current.start("Why?");

    assert.strictEqual(current.fail(), "Why?");
  });

  it("keeps the stored turns unchanged on failure", function () {
    const current = session();
    current.start("Why?");
    current.append("partial");

    current.fail();

    assert.deepStrictEqual(current.thread.turns, []);
  });

  it("returns completed turns as history", function () {
    const thread = createThread.run();
    const current = new ThreadSession(thread, clock, new ThreadModeRule());

    assert.deepStrictEqual(current.history(), thread.turns);
  });

  it("stores the session id on completion", function () {
    const current = session();
    current.start("Why?");
    current.attachSession("s1");

    const thread = current.complete();

    assert.strictEqual(thread.sessionId, "s1");
  });

  it("keeps the stored session id when no new one arrives", function () {
    const thread = createThread.run({ sessionId: "s1" });
    const current = new ThreadSession(thread, clock, new ThreadModeRule());
    current.start("And?");

    const completed = current.complete();

    assert.strictEqual(completed.sessionId, "s1");
  });

  it("reports the session id of a running answer", function () {
    const current = session();
    current.start("Why?");

    current.attachSession("s1");

    assert.strictEqual(current.sessionId, "s1");
  });

  it("drops an uncommitted session id on failure", function () {
    const current = session();
    current.start("Why?");
    current.attachSession("s1");

    current.fail();

    assert.strictEqual(current.sessionId, undefined);
  });

  it("keeps the stored session id on failure", function () {
    const thread = createThread.run({ sessionId: "s1" });
    const current = new ThreadSession(thread, clock, new ThreadModeRule());
    current.start("And?");

    current.fail();

    assert.strictEqual(current.sessionId, "s1");
  });

  it("ignores a session id when idle", function () {
    const current = session();

    current.attachSession("s1");

    assert.strictEqual(current.sessionId, undefined);
  });

  it("ignores deltas when idle", function () {
    const current = session();

    current.append("stray");

    assert.strictEqual(current.pendingAnswer, "");
  });

  it("has no mode before a new thread's first answer", function () {
    const thread = createThread.run({ turns: [], mode: undefined });
    const current = new ThreadSession(thread, clock, new ThreadModeRule());

    assert.strictEqual(current.mode, undefined);
  });

  it("reports the stored mode", function () {
    const thread = createThread.run({ mode: "checkout", sessionId: "s1" });
    const current = new ThreadSession(thread, clock, new ThreadModeRule());

    assert.strictEqual(current.mode, "checkout");
  });

  it("stores a new thread as a checkout thread when the backend opened a session", function () {
    const thread = createThread.run({ turns: [], mode: undefined });
    const current = new ThreadSession(thread, clock, new ThreadModeRule());
    current.start("Why?");
    current.attachSession("s1");

    const completed = current.complete();

    assert.strictEqual(completed.mode, "checkout");
  });

  it("stores a new thread in the mode the backend announced with its session", function () {
    const thread = createThread.run({ turns: [], mode: undefined });
    const current = new ThreadSession(thread, clock, new ThreadModeRule());
    current.start("Why?");
    current.attachSession("s1", "working-copy");

    const completed = current.complete();

    assert.strictEqual(completed.mode, "working-copy");
  });

  it("keeps a thread's own mode over the one the backend announced", function () {
    const thread = createThread.run({ turns: [], mode: "checkout" });
    const current = new ThreadSession(thread, clock, new ThreadModeRule());
    current.start("Why?");
    current.attachSession("s1", "working-copy");

    const completed = current.complete();

    assert.strictEqual(completed.mode, "checkout");
  });

  it("forgets an announced mode when the answer fails", function () {
    const current = new ThreadSession(createThread.run({ turns: [], mode: undefined }), clock, new ThreadModeRule());
    current.start("Why?");
    current.attachSession("s1", "working-copy");
    current.fail();
    current.start("Why?");

    const completed = current.complete();

    assert.strictEqual(completed.mode, "diff");
  });

  it("stores a new thread as a diff thread when the backend opened no session", function () {
    const thread = createThread.run({ turns: [], mode: undefined });
    const current = new ThreadSession(thread, clock, new ThreadModeRule());
    current.start("Why?");

    const completed = current.complete();

    assert.strictEqual(completed.mode, "diff");
  });

  it("takes a picked mode before the first question", function () {
    const current = new ThreadSession(createThread.run({ turns: [], mode: undefined }), clock, new ThreadModeRule());

    current.chooseMode("checkout");

    assert.strictEqual(current.mode, "checkout");
  });

  it("stores the picked mode on completion, even without a session", function () {
    const current = new ThreadSession(createThread.run({ turns: [], mode: undefined }), clock, new ThreadModeRule());
    current.chooseMode("checkout");
    current.start("Why?");

    const completed = current.complete();

    assert.strictEqual(completed.mode, "checkout");
  });

  it("ignores a picked mode once the thread has an answer", function () {
    const current = new ThreadSession(createThread.run({ mode: "diff" }), clock, new ThreadModeRule());

    current.chooseMode("checkout");

    assert.strictEqual(current.mode, "diff");
  });

  it("ignores a picked mode while the first question is answered", function () {
    const current = new ThreadSession(createThread.run({ turns: [], mode: undefined }), clock, new ThreadModeRule());
    current.start("Why?");

    current.chooseMode("checkout");

    assert.strictEqual(current.mode, undefined);
  });

  it("can pick a mode only before the first question", function () {
    const current = session();
    const before = current.canChooseMode;
    current.start("Why?");

    assert.deepStrictEqual([before, current.canChooseMode], [true, false]);
  });

  it("has no model before a new thread's first answer", function () {
    const current = session();

    assert.strictEqual(current.model, undefined);
  });

  it("takes a picked model before the first question", function () {
    const current = session();

    current.chooseModel("local");

    assert.strictEqual(current.model, "local");
  });

  it("ignores a picked model once the thread has an answer", function () {
    const current = new ThreadSession(createThread.run({ model: "opus" }), clock, new ThreadModeRule());

    current.chooseModel("local");

    assert.strictEqual(current.model, "opus");
  });

  it("stores the model the question was sent with", function () {
    const current = session();
    current.start("Why?", "local");

    const completed = current.complete();

    assert.strictEqual(completed.model, "local");
  });

  it("stores the model the backend announced with its session", function () {
    const current = session();
    current.start("Why?");
    current.attachSession("s1", "checkout", "opus");

    const completed = current.complete();

    assert.strictEqual(completed.model, "opus");
  });

  it("keeps the sent model when the session event names none", function () {
    const current = session();
    current.start("Why?", "opus");
    current.attachSession("s1", "checkout");

    const completed = current.complete();

    assert.strictEqual(completed.model, "opus");
  });

  it("stores the sent model over a picked one that the settling replaced", function () {
    const current = session();
    current.chooseModel("local");
    current.start("Why?", "opus");

    const completed = current.complete();

    assert.strictEqual(completed.model, "opus");
  });

  it("leaves the model unset when none was sent or announced", function () {
    const current = session();
    current.start("Why?");

    const completed = current.complete();

    assert.strictEqual(completed.model, undefined);
  });

  it("forgets the sent model when the answer fails", function () {
    const current = session();
    current.start("Why?", "opus");
    current.fail();
    current.start("Why?");

    const completed = current.complete();

    assert.strictEqual(completed.model, undefined);
  });

  it("keeps the thread's mode on completion", function () {
    const thread = createThread.run({ mode: "checkout" });
    const current = new ThreadSession(thread, clock, new ThreadModeRule());
    current.start("And?");

    const completed = current.complete();

    assert.strictEqual(completed.mode, "checkout");
  });

  it("stores the tool calls with the answer", function () {
    const current = session();
    current.start("Why?");
    current.addTool({ name: "Read", target: "a.ts" });
    current.append("Because.");

    const thread = current.complete();

    assert.deepStrictEqual(thread.turns.at(-1), { role: "assistant", text: "Because.", tools: [{ name: "Read", target: "a.ts" }] });
  });

  it("keeps the array of tool calls once the answer is complete, so an expanded list stays expanded", function () {
    const current = session();
    current.start("Why?");
    current.addTool({ name: "Read", target: "a.ts" });
    const pending = current.pendingTools;

    const thread = current.complete();

    assert.strictEqual(thread.turns.at(-1)?.tools === pending, true);
  });

  it("forgets the tool calls of a failed answer", function () {
    const current = session();
    current.start("Why?");
    current.addTool({ name: "Read", target: "a.ts" });

    current.fail();

    assert.deepStrictEqual(current.pendingTools, []);
  });

  it("ignores a tool call while idle", function () {
    const current = session();

    current.addTool({ name: "Read", target: "a.ts" });

    assert.deepStrictEqual(current.pendingTools, []);
  });

  it("leaves the tool calls out of the history", function () {
    const thread = createThread.run({ turns: [{ role: "assistant", text: "a", tools: [{ name: "Read", target: "a.ts" }] }] });
    const current = new ThreadSession(thread, clock, new ThreadModeRule());

    assert.deepStrictEqual(current.history(), [{ role: "assistant", text: "a" }]);
  });
});
