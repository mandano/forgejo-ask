import assert from "node:assert";
import { describe, it } from "node:test";
import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import AskModeGuard from "@forgejo-ask/shared/AskModeGuard";
import ToolCallGuard from "@forgejo-ask/shared/ToolCallGuard";
import StreamEventGuard from "@forgejo-ask/shared/StreamEventGuard";
import AskClient from "../../src/backend/AskClient";
import AskResponseReader from "../../src/backend/AskResponseReader";
import ProtocolVersionCheck from "../../src/backend/ProtocolVersionCheck";
import QuestionBodyBuilder from "../../src/backend/QuestionBodyBuilder";
import SseParser from "../../src/backend/SseParser";
import type SettingsStore from "../../src/settings/SettingsStore";
import CreateSettingsStore from "../settings/CreateSettingsStore";
import AskListener from "./AskListener";
import StreamingTransport from "./StreamingTransport";

describe("AskClient", function () {
  const request: AskRequestDto = {
    question: "Why?",
    repo: "spike/demo",
    target: { kind: "pr", pr: 1, title: "t", description: "d" },
    filePath: "a.ts",
    hunk: "",
    diff: "",
    diffTrimmed: false,
    history: [],
  };
  const parser = new SseParser(new StreamEventGuard(new AskModeGuard(), new ToolCallGuard()));

  function settings(secret = "s3cret"): SettingsStore {
    return new CreateSettingsStore().run(secret);
  }

  const versions = new ProtocolVersionCheck(1, "userscript");

  async function ask(transport: StreamingTransport, store = settings()): Promise<AskListener> {
    const listener = new AskListener();
    const client = new AskClient(store, transport, parser, new QuestionBodyBuilder("https://git.example.org"), versions);
    await client.ask(request, listener, new AbortController().signal);
    return listener;
  }

  it("streams the answer of a backend that sends no protocol event", async function () {
    const transport = new StreamingTransport(200, ['data: {"type":"delta","text":"Hi"}\n\ndata: {"type":"done"}\n\n']);

    const listener = await ask(transport);

    assert.deepStrictEqual(listener.events, [{ type: "delta", text: "Hi" }, { type: "done" }]);
  });

  it("aborts the request when the backend speaks another protocol version", async function () {
    const transport = new StreamingTransport(200, ['data: {"type":"protocol","version":2}\n\n']);

    await ask(transport);

    const signal = transport.signals[0];
    if (signal === undefined) {
      assert.fail("a request should have been sent");
    }
    assert.strictEqual(signal.aborted, true);
  });

  it("reports only the protocol mismatch when the backend speaks another version", async function () {
    const transport = new StreamingTransport(200, ['data: {"type":"protocol","version":2}\n\n']);

    const listener = await ask(transport);

    assert.deepStrictEqual(listener.events, [
      { type: "error", message: "The backend speaks protocol version 2, this userscript version 1. Update the userscript." },
    ]);
  });

  it("doesn't abort the request when the caller's signal stays open", async function () {
    const transport = new StreamingTransport(200, ['data: {"type":"protocol","version":1}\n\ndata: {"type":"done"}\n\n']);

    await ask(transport);

    const signal = transport.signals[0];
    if (signal === undefined) {
      assert.fail("a request should have been sent");
    }
    assert.strictEqual(signal.aborted, false);
  });

  it("streams the events of a 200 response", async function () {
    const transport = new StreamingTransport(200, ['data: {"type":"delta","text":"Hi"}\n\ndata: {"ty', 'pe":"done"}\n\n']);

    const listener = await ask(transport);

    assert.deepStrictEqual(listener.events, [{ type: "delta", text: "Hi" }, { type: "done" }]);
  });

  it("sends a first question with the secret to the questions path", async function () {
    const transport = new StreamingTransport(200, ['data: {"type":"done"}\n\n']);

    await ask(transport);

    const sent = transport.requests[0];
    if (sent === undefined) {
      assert.fail("a request should have been sent");
    }
    assert.deepStrictEqual([sent.url, sent.headers["x-forgejo-ask-secret"]], ["http://127.0.0.1:8787/v1/questions", "s3cret"]);
  });

  it("sends a follow-up to its session's questions path", async function () {
    const transport = new StreamingTransport(200, ['data: {"type":"done"}\n\n']);
    const listener = new AskListener();

    await new AskClient(settings(), transport, parser, new QuestionBodyBuilder("https://git.example.org"), versions).ask({ ...request, sessionId: "s1" }, listener, new AbortController().signal);

    const sent = transport.requests[0];
    if (sent === undefined) {
      assert.fail("a request should have been sent");
    }
    assert.strictEqual(sent.url, "http://127.0.0.1:8787/v1/sessions/s1/questions");
  });

  it("leaves the session id out of the body", async function () {
    const transport = new StreamingTransport(200, ['data: {"type":"done"}\n\n']);
    const listener = new AskListener();

    await new AskClient(settings(), transport, parser, new QuestionBodyBuilder("https://git.example.org"), versions).ask({ ...request, sessionId: "s1" }, listener, new AbortController().signal);

    const sent = transport.requests[0];
    if (sent === undefined) {
      assert.fail("a request should have been sent");
    }
    if (sent.body === undefined) {
      assert.fail("the request should have a body");
    }
    assert.doesNotMatch(sent.body, /sessionId/);
  });

  it("sends nothing without a secret", async function () {
    const transport = new StreamingTransport(200);

    const listener = await ask(transport, settings(""));

    assert.strictEqual(transport.requests.length, 0);
    assert.match(String(Reflect.get(listener.events[0] ?? {}, "message")), /secret/);
  });

  it("reports an early end of the stream", async function () {
    const transport = new StreamingTransport(200, ['data: {"type":"delta","text":"Hi"}\n\n']);

    const listener = await ask(transport);

    assert.deepStrictEqual(listener.events.at(-1), {
      type: "error",
      message: "The backend closed the connection before the answer was complete.",
    });
  });

  it("reports the error of a 400 response", async function () {
    const transport = new StreamingTransport(400, ['{"error":"question must be a string"}']);

    const listener = await ask(transport);

    assert.deepStrictEqual(listener.events, [{ type: "error", message: `The backend answered 400: question must be a string. ${AskResponseReader.DETAILS_HINT}` }]);
  });

  it("explains a rejected secret", async function () {
    const transport = new StreamingTransport(401, ['{"error":"missing or wrong secret"}']);

    const listener = await ask(transport);

    assert.match(String(Reflect.get(listener.events[0] ?? {}, "message")), /rejected the secret/);
  });

  it("reports an unreachable backend", async function () {
    const listener = await ask(new StreamingTransport(undefined));

    assert.match(String(Reflect.get(listener.events[0] ?? {}, "message")), /Could not reach the backend/);
  });

  it("sends only one final event", async function () {
    const transport = new StreamingTransport(200, ['data: {"type":"done"}\n\ndata: {"type":"done"}\n\n']);

    const listener = await ask(transport);

    assert.deepStrictEqual(listener.events, [{ type: "done" }]);
  });

  it("reports the very request it sends", async function () {
    const transport = new StreamingTransport(200, ['data: {"type":"done"}\n\n']);

    const listener = await ask(transport);

    assert.strictEqual(listener.requests.length, 1);
    assert.strictEqual(listener.requests[0], transport.requests[0]);
  });

  it("reports no request when it sends none", async function () {
    const listener = await ask(new StreamingTransport(200), settings(""));

    assert.deepStrictEqual(listener.requests, []);
  });
});
