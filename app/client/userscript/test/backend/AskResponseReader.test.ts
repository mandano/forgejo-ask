import assert from "node:assert";
import { describe, it } from "node:test";
import AskModeGuard from "@forgejo-ask/shared/AskModeGuard";
import ToolCallGuard from "@forgejo-ask/shared/ToolCallGuard";
import StreamEventGuard from "@forgejo-ask/shared/StreamEventGuard";
import AskResponseReader from "../../src/backend/AskResponseReader";
import ProtocolVersionCheck from "../../src/backend/ProtocolVersionCheck";
import SseParser from "../../src/backend/SseParser";
import AskListener from "./AskListener";

describe("AskResponseReader", function () {
  function reader(listener: AskListener, stop = new AbortController()): AskResponseReader {
    return new AskResponseReader(new SseParser(new StreamEventGuard(new AskModeGuard(), new ToolCallGuard())), listener, new ProtocolVersionCheck(1, "userscript"), stop);
  }

  it("doesn't forward a matching protocol event", function () {
    const listener = new AskListener();
    const current = reader(listener);
    current.onStatus(200);

    current.onText('data: {"type":"protocol","version":1}\n\ndata: {"type":"done"}\n\n');

    assert.deepStrictEqual(listener.events, [{ type: "done" }]);
  });

  it("ends the stream with an error for another protocol version", function () {
    const listener = new AskListener();
    const current = reader(listener);
    current.onStatus(200);

    current.onText('data: {"type":"protocol","version":2}\n\ndata: {"type":"delta","text":"Hi"}\n\n');
    current.finish();

    assert.deepStrictEqual(listener.events, [
      { type: "error", message: "The backend speaks protocol version 2, this userscript version 1. Update the userscript." },
    ]);
  });

  it("aborts the request for another protocol version", function () {
    const stop = new AbortController();
    const current = reader(new AskListener(), stop);
    current.onStatus(200);

    current.onText('data: {"type":"protocol","version":2}\n\n');

    assert.strictEqual(stop.signal.aborted, true);
  });

  it("doesn't abort the request for a matching protocol version", function () {
    const stop = new AbortController();
    const current = reader(new AskListener(), stop);
    current.onStatus(200);

    current.onText('data: {"type":"protocol","version":1}\n\n');

    assert.strictEqual(stop.signal.aborted, false);
  });

  it("adds nothing on finish after a final event", function () {
    const listener = new AskListener();
    const current = reader(listener);
    current.onStatus(200);
    current.onText('data: {"type":"done"}\n\n');

    current.finish();

    assert.deepStrictEqual(listener.events, [{ type: "done" }]);
  });

  it("forwards the answer that follows a session event", function () {
    const listener = new AskListener();
    const current = reader(listener);
    current.onStatus(200);
    current.onText('data: {"type":"session","sessionId":"s1","mode":"checkout"}\n\n');
    current.onText('data: {"type":"delta","text":"Hi"}\n\ndata: {"type":"done"}\n\n');

    current.finish();

    assert.deepStrictEqual(listener.events, [
      { type: "session", sessionId: "s1", mode: "checkout" },
      { type: "delta", text: "Hi" },
      { type: "done" },
    ]);
  });

  it("reports an error on finish when only a session event arrived", function () {
    const listener = new AskListener();
    const current = reader(listener);
    current.onStatus(200);
    current.onText('data: {"type":"session","sessionId":"s1"}\n\n');

    current.finish();

    assert.deepStrictEqual(listener.events, [
      { type: "session", sessionId: "s1" },
      { type: "error", message: "The backend closed the connection before the answer was complete." },
    ]);
  });

  it("reports a status without error body", function () {
    const listener = new AskListener();
    const current = reader(listener);
    current.onStatus(500);

    current.finish();

    assert.deepStrictEqual(listener.events, [{ type: "error", message: `The backend answered 500. ${AskResponseReader.DETAILS_HINT}` }]);
  });
});
