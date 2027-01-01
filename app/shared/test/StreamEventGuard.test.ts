import assert from "node:assert";
import { describe, it } from "node:test";
import AskModeGuard from "../src/AskModeGuard";
import StreamEventGuard from "../src/StreamEventGuard";
import ToolCallGuard from "../src/ToolCallGuard";

describe("StreamEventGuard", function () {
  const guard = new StreamEventGuard(new AskModeGuard(), new ToolCallGuard());

  it("accepts a delta event", function () {
    assert.deepStrictEqual(guard.check({ type: "delta", text: "hi" }), { type: "delta", text: "hi" });
  });

  it("accepts a done event", function () {
    assert.deepStrictEqual(guard.check({ type: "done" }), { type: "done" });
  });

  it("accepts an error event", function () {
    assert.deepStrictEqual(guard.check({ type: "error", message: "boom" }), { type: "error", message: "boom" });
  });

  it("accepts a session event", function () {
    assert.deepStrictEqual(guard.check({ type: "session", sessionId: "s1" }), { type: "session", sessionId: "s1" });
  });

  it("keeps the mode of a session event", function () {
    const event = { type: "session", sessionId: "s1", mode: "working-copy" };

    assert.deepStrictEqual(guard.check(event), event);
  });

  it("drops an unknown mode of a session event", function () {
    const event = { type: "session", sessionId: "s1", mode: "agent" };

    assert.deepStrictEqual(guard.check(event), { type: "session", sessionId: "s1" });
  });

  it("keeps the model of a session event", function () {
    const event = { type: "session", sessionId: "s1", mode: "checkout", model: "opus" };

    assert.deepStrictEqual(guard.check(event), event);
  });

  it("drops a model of a session event that isn't a string", function () {
    const event = { type: "session", sessionId: "s1", model: 7 };

    assert.deepStrictEqual(guard.check(event), { type: "session", sessionId: "s1" });
  });

  it("drops an empty model of a session event", function () {
    const event = { type: "session", sessionId: "s1", model: "" };

    assert.deepStrictEqual(guard.check(event), { type: "session", sessionId: "s1" });
  });

  it("accepts a protocol event", function () {
    assert.deepStrictEqual(guard.check({ type: "protocol", version: 2 }), { type: "protocol", version: 2 });
  });

  it("rejects a protocol event without a version", function () {
    assert.strictEqual(guard.check({ type: "protocol" }), undefined);
  });

  it("rejects a protocol event whose version isn't an integer", function () {
    assert.strictEqual(guard.check({ type: "protocol", version: 1.5 }), undefined);
  });

  it("rejects a protocol event whose version is a string", function () {
    assert.strictEqual(guard.check({ type: "protocol", version: "1" }), undefined);
  });

  it("rejects a protocol event with version 0", function () {
    assert.strictEqual(guard.check({ type: "protocol", version: 0 }), undefined);
  });

  it("rejects a session event without an id", function () {
    assert.strictEqual(guard.check({ type: "session" }), undefined);
  });

  it("drops unknown properties", function () {
    assert.deepStrictEqual(guard.check({ type: "done", extra: 1 }), { type: "done" });
  });

  it("rejects a delta without text", function () {
    assert.strictEqual(guard.check({ type: "delta" }), undefined);
  });

  it("rejects an unknown type", function () {
    assert.strictEqual(guard.check({ type: "other" }), undefined);
  });

  it("rejects null", function () {
    assert.strictEqual(guard.check(null), undefined);
  });

  it("accepts a tool event", function () {
    const event = { type: "tool", call: { name: "Read", target: "a.ts" } };

    assert.deepStrictEqual(guard.check(event), event);
  });

  it("rejects a tool event with a malformed call", function () {
    assert.strictEqual(guard.check({ type: "tool", call: { name: "Read" } }), undefined);
  });
});
