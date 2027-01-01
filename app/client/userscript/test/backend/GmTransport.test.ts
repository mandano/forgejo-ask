import assert from "node:assert";
import { describe, it } from "node:test";
import GmTransport from "../../src/backend/GmTransport";
import type TransportRequestDto from "../../src/backend/TransportRequestDto";
import GmXhr from "./GmXhr";
import TransportListener from "./TransportListener";

describe("GmTransport", function () {
  const request: TransportRequestDto = { method: "POST", url: "http://127.0.0.1:8787/ask", headers: { a: "b" }, body: "{}" };

  function start(signal = new AbortController().signal, sent = request): { xhr: GmXhr; listener: TransportListener; done: Promise<void> } {
    const xhr = new GmXhr();
    const listener = new TransportListener();
    const done = new GmTransport((details) => xhr.run(details)).send(sent, listener, signal);
    return { xhr, listener, done };
  }

  it("posts the body", function () {
    const { xhr } = start();

    assert.strictEqual(xhr.sent().data, "{}");
  });

  it("sends the request's method", function () {
    const get: TransportRequestDto = { method: "GET", url: "http://127.0.0.1:8787/capabilities", headers: {} };
    const { xhr } = start(new AbortController().signal, get);

    assert.strictEqual(xhr.sent().method, "GET");
  });

  it("forwards only the new text of each progress event", async function () {
    const { xhr, listener, done } = start();
    const details = xhr.sent();

    details.onprogress?.({ status: 200, readyState: 3, responseText: "ab" });
    details.onprogress?.({ status: 200, readyState: 3, responseText: "abcd" });
    details.onload?.({ status: 200, readyState: 4, responseText: "abcd" });
    await done;

    assert.deepStrictEqual(listener.texts, ["ab", "cd"]);
  });

  it("reports the status once", async function () {
    const { xhr, listener, done } = start();
    const details = xhr.sent();

    details.onreadystatechange?.({ status: 401, readyState: 2, responseText: "" });
    details.onload?.({ status: 401, readyState: 4, responseText: "{}" });
    await done;

    assert.deepStrictEqual(listener.statuses, [401]);
  });

  it("rejects on a network error", async function () {
    const { xhr, done } = start();

    xhr.sent().onerror?.({ status: 0, readyState: 4, responseText: "" });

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
