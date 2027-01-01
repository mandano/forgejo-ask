import assert from "node:assert";
import { describe, it } from "node:test";
import SseEventFormatter from "../../src/http/SseEventFormatter";

describe("SseEventFormatter", function () {
  const formatter = new SseEventFormatter();

  it("formats an event as one data line", function () {
    const message = formatter.format({ type: "done" });

    assert.strictEqual(message, 'data: {"type":"done"}\n\n');
  });

  it("escapes newlines in delta text", function () {
    const message = formatter.format({ type: "delta", text: "a\nb" });

    assert.strictEqual(message, 'data: {"type":"delta","text":"a\\nb"}\n\n');
  });
});
