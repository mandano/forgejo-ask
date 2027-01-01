import assert from "node:assert";
import { describe, it } from "node:test";
import GmStreamTransport from "../../src/backend/GmStreamTransport";
import StreamTextReader from "../../src/backend/StreamTextReader";
import type TransportRequestDto from "../../src/backend/TransportRequestDto";
import WindowTimer from "../../src/timing/WindowTimer";
import BodyStream from "./BodyStream";
import GmXhr from "./GmXhr";
import TransportListener from "./TransportListener";

describe("GmStreamTransport", function () {
  const request: TransportRequestDto = { method: "POST", url: "http://127.0.0.1:8787/ask", headers: { a: "b" }, body: "{}" };

  function start(signal = new AbortController().signal): { xhr: GmXhr; listener: TransportListener; done: Promise<void> } {
    const xhr = new GmXhr();
    const listener = new TransportListener();
    const timer = new WindowTimer(setTimeout);
    const transport = new GmStreamTransport((details) => xhr.run(details), new StreamTextReader(), timer);
    const done = transport.send(request, listener, signal);
    return { xhr, listener, done };
  }

  it("asks the manager for a stream", function () {
    const { xhr } = start();

    assert.strictEqual(xhr.sent().responseType, "stream");
  });

  it("sends the method, headers and body", function () {
    const { xhr } = start();
    const { method, headers, data } = xhr.sent();

    assert.deepStrictEqual({ method, headers, data }, { method: "POST", headers: { a: "b" }, data: "{}" });
  });

  it("resolves with the whole body once the request is loaded", async function () {
    const { xhr, listener, done } = start();
    const body = new BodyStream();
    const details = xhr.sent();

    details.onreadystatechange?.({ status: 200, readyState: 2, response: body.stream });
    body.send("ab");
    body.send("cd");
    details.onload?.({ status: 200, readyState: 4, response: body.stream });
    await done;

    assert.deepStrictEqual(listener.texts, ["ab", "cd"]);
  });

  it("rejects when the stream breaks off, without waiting for the manager", async function () {
    const { xhr, done } = start();
    const body = new BodyStream();

    xhr.sent().onreadystatechange?.({ status: 200, readyState: 2, response: body.stream });
    body.fail(new Error("connection lost"));

    await assert.rejects(done, { message: "connection lost" });
  });

  it("rejects on a network error", async function () {
    const { xhr, done } = start();

    xhr.sent().onerror?.({ status: 0, readyState: 4 });

    await assert.rejects(done);
  });

  it("aborts the request with the signal", function () {
    const controller = new AbortController();
    const { xhr, done } = start(controller.signal);
    done.catch(function () {});

    controller.abort();

    assert.strictEqual(xhr.aborted, true);
  });
});
