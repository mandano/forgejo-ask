import assert from "node:assert";
import { describe, it } from "node:test";
import AskModeGuard from "@forgejo-ask/shared/AskModeGuard";
import ToolCallGuard from "@forgejo-ask/shared/ToolCallGuard";
import StreamEventGuard from "@forgejo-ask/shared/StreamEventGuard";
import SseParser from "../../src/backend/SseParser";

describe("SseParser", function () {
  const parser = new SseParser(new StreamEventGuard(new AskModeGuard(), new ToolCallGuard()));

  it("parses complete messages", function () {
    const result = parser.parse('data: {"type":"delta","text":"a"}\n\ndata: {"type":"done"}\n\n');

    assert.deepStrictEqual(result, {
      events: [{ type: "delta", text: "a" }, { type: "done" }],
      rest: "",
    });
  });

  it("keeps an incomplete message as rest", function () {
    const result = parser.parse('data: {"type":"delta","text":"a"}\n\ndata: {"ty');

    assert.strictEqual(result.rest, 'data: {"ty');
  });

  it("parses a message split across chunks", function () {
    const first = parser.parse('data: {"type":"de');

    const second = parser.parse(`${first.rest}lta","text":"b"}\n\n`);

    assert.deepStrictEqual(second.events, [{ type: "delta", text: "b" }]);
  });

  it("accepts CRLF line endings", function () {
    const result = parser.parse('data: {"type":"done"}\r\n\r\n');

    assert.deepStrictEqual(result.events, [{ type: "done" }]);
  });

  it("skips the backend's keep-alive comment", function () {
    const result = parser.parse(": keep-alive\n\n");

    assert.deepStrictEqual(result, { events: [], rest: "" });
  });

  it("skips comments and malformed data", function () {
    const result = parser.parse(': ping\n\ndata: {oops\n\ndata: {"type":"done"}\n\n');

    assert.deepStrictEqual(result.events, [{ type: "done" }]);
  });
});
