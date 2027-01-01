import assert from "node:assert";
import { describe, it } from "node:test";
import AskModeGuard from "@forgejo-ask/shared/AskModeGuard";
import ToolCallGuard from "@forgejo-ask/shared/ToolCallGuard";
import LineContentGuard from "../../src/threads/LineContentGuard";
import ThreadGuard from "../../src/threads/ThreadGuard";
import ThreadModeRule from "../../src/threads/ThreadModeRule";
import CreateLineContent from "./CreateLineContent";
import CreateThread from "./CreateThread";

describe("ThreadGuard", function () {
  const guard = new ThreadGuard(new AskModeGuard(), new ThreadModeRule(), new LineContentGuard(), new ToolCallGuard());
  const createThread = new CreateThread();

  it("accepts a line thread", function () {
    const thread = createThread.run();

    assert.deepStrictEqual(guard.check(thread), thread);
  });

  it("accepts a file thread without line", function () {
    const thread = createThread.run();
    delete thread.line;

    assert.deepStrictEqual(guard.check(thread), { ...thread, line: undefined });
  });

  it("keeps the session id", function () {
    const thread = createThread.run({ sessionId: "s1" });

    assert.deepStrictEqual(guard.check(thread), thread);
  });

  it("drops a session id that is not a string", function () {
    const thread = { ...createThread.run(), sessionId: 5 };

    assert.deepStrictEqual(guard.check(thread), createThread.run());
  });

  it("keeps the model", function () {
    const thread = createThread.run({ model: "opus" });

    assert.deepStrictEqual(guard.check(thread), thread);
  });

  it("leaves an older thread without model, so the backend's default applies", function () {
    const thread = createThread.run();

    const checked = guard.check(thread);

    if (checked === undefined) {
      assert.fail("thread should be accepted");
    }
    assert.strictEqual(checked.model, undefined);
  });

  it("drops a model that is not a string but keeps the thread", function () {
    const thread = { ...createThread.run(), model: 5 };

    assert.deepStrictEqual(guard.check(thread), createThread.run());
  });

  it("keeps the line's content", function () {
    const thread = createThread.run({ content: new CreateLineContent().run() });

    assert.deepStrictEqual(guard.check(thread), thread);
  });

  it("drops malformed content but keeps the thread", function () {
    const thread = { ...createThread.run(), content: { text: 3 } };

    assert.deepStrictEqual(guard.check(thread), createThread.run());
  });

  it("drops content of a file thread", function () {
    const thread = { ...createThread.run({ line: undefined }), content: new CreateLineContent().run() };

    assert.deepStrictEqual(guard.check(thread), createThread.run({ line: undefined }));
  });

  it("keeps an orphaned line thread", function () {
    const thread = createThread.run({ orphaned: true });

    assert.deepStrictEqual(guard.check(thread), thread);
  });

  it("reads a thread with orphaned false as a line thread", function () {
    const thread = createThread.run({ orphaned: false });

    assert.deepStrictEqual(guard.check(thread), createThread.run());
  });

  it("rejects an orphaned flag that is not a boolean", function () {
    const thread = { ...createThread.run(), orphaned: "yes" };

    assert.strictEqual(guard.check(thread), undefined);
  });

  it("rejects an orphaned thread without line", function () {
    const thread = createThread.run({ line: undefined, orphaned: true });

    assert.strictEqual(guard.check(thread), undefined);
  });

  it("rejects a bad side", function () {
    const thread = { ...createThread.run(), line: { side: "up", number: 1 } };

    assert.strictEqual(guard.check(thread), undefined);
  });

  it("rejects a bad turn", function () {
    const thread = { ...createThread.run(), turns: [{ role: "system", text: "x" }] };

    assert.strictEqual(guard.check(thread), undefined);
  });

  it("accepts a PR thread without file path and line", function () {
    const thread = createThread.run();
    delete thread.filePath;
    delete thread.line;

    assert.deepStrictEqual(guard.check(thread), { ...thread, filePath: undefined, line: undefined });
  });

  it("rejects a line without file path", function () {
    const thread = createThread.run();
    delete thread.filePath;

    assert.strictEqual(guard.check(thread), undefined);
  });

  it("rejects a file path that is not a string", function () {
    const thread = { ...createThread.run(), filePath: 3 };

    assert.strictEqual(guard.check(thread), undefined);
  });

  it("rejects an empty file path", function () {
    const thread = createThread.run({ filePath: "" });

    assert.strictEqual(guard.check(thread), undefined);
  });

  it("rejects a non-object", function () {
    assert.strictEqual(guard.check("thread"), undefined);
  });

  it("keeps the mode", function () {
    const thread = createThread.run({ mode: "checkout" });

    const checked = guard.check(thread);

    if (checked === undefined) {
      assert.fail("thread should be accepted");
    }
    assert.strictEqual(checked.mode, "checkout");
  });

  it("treats an old thread with a session as a checkout thread", function () {
    const thread = createThread.run({ sessionId: "s1" });
    delete thread.mode;

    const checked = guard.check(thread);

    if (checked === undefined) {
      assert.fail("thread should be accepted");
    }
    assert.strictEqual(checked.mode, "checkout");
  });

  it("treats an old thread without a session as a diff thread", function () {
    const thread = createThread.run({ mode: "checkout" });
    delete thread.mode;

    const checked = guard.check(thread);

    if (checked === undefined) {
      assert.fail("thread should be accepted");
    }
    assert.strictEqual(checked.mode, "diff");
  });

  it("infers the mode in place of a malformed one", function () {
    const thread = { ...createThread.run({ sessionId: "s1" }), mode: "agent" };

    const checked = guard.check(thread);

    if (checked === undefined) {
      assert.fail("thread should be accepted");
    }
    assert.strictEqual(checked.mode, "checkout");
  });

  it("keeps an answer's tool calls", function () {
    const thread = createThread.run({ turns: [{ role: "assistant", text: "a", tools: [{ name: "Read", target: "a.ts" }] }] });

    assert.deepStrictEqual(guard.check(thread), thread);
  });

  it("drops a malformed tool call but keeps the turn", function () {
    const thread = { ...createThread.run(), turns: [{ role: "assistant", text: "a", tools: [{ name: "Bash", target: "ls" }] }] };

    assert.deepStrictEqual(guard.check(thread), createThread.run({ turns: [{ role: "assistant", text: "a" }] }));
  });

  it("drops tool calls that aren't a list", function () {
    const thread = { ...createThread.run(), turns: [{ role: "assistant", text: "a", tools: "Read" }] };

    assert.deepStrictEqual(guard.check(thread), createThread.run({ turns: [{ role: "assistant", text: "a" }] }));
  });
});
