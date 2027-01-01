import assert from "node:assert";
import { beforeEach, describe, it } from "node:test";
import type TransportRequestDto from "userscript/backend/TransportRequestDto";
import TransportListener from "userscript/test/backend/TransportListener";
import PortExchange from "../../src/relay/PortExchange";
import PortTransport from "../../src/relay/PortTransport";
import RelayMessageGuard from "../../src/relay/RelayMessageGuard";
import InvalidatedRuntime from "../browser/InvalidatedRuntime";
import type Port from "../browser/Port";
import Runtime from "../browser/Runtime";

describe("PortTransport", function () {
  const request: TransportRequestDto = { method: "POST", url: "http://127.0.0.1:8787/v1/questions", headers: { a: "b" }, body: "{}" };
  let runtime: Runtime;
  let listener: TransportListener;
  let controller: AbortController;

  beforeEach(function () {
    runtime = new Runtime();
    listener = new TransportListener();
    controller = new AbortController();
  });

  function send(): Promise<void> {
    const transport = new PortTransport(runtime, new RelayMessageGuard());
    return transport.send(request, listener, controller.signal);
  }

  /** The background's end of the port. */
  function background(): Port {
    const port = runtime.accepted[0];
    if (port === undefined) {
      assert.fail("a port should have been opened");
    }
    return port;
  }

  it("opens a port with the relay's name", async function () {
    const sending = send();
    background().postMessage({ type: "end" });
    await sending;

    assert.strictEqual(background().name, "forgejo-ask-backend");
  });

  it("sends the request to the background", async function () {
    const sending = send();
    background().postMessage({ type: "end" });
    await sending;

    assert.deepStrictEqual(background().received, [request]);
  });

  it("reports the status", async function () {
    const sending = send();
    background().postMessage({ type: "status", status: 401 });
    background().postMessage({ type: "end" });
    await sending;

    assert.deepStrictEqual(listener.statuses, [401]);
  });

  it("hands over each piece of the body", async function () {
    const sending = send();
    background().postMessage({ type: "text", text: "a" });
    background().postMessage({ type: "text", text: "b" });
    background().postMessage({ type: "end" });
    await sending;

    assert.deepStrictEqual(listener.texts, ["a", "b"]);
  });

  it("confirms the status and each piece of the body, which keeps Firefox's background running", async function () {
    const sending = send();
    background().postMessage({ type: "status", status: 200 });
    background().postMessage({ type: "text", text: ": keep-alive" });
    background().postMessage({ type: "end" });
    await sending;

    assert.deepStrictEqual(background().received, [request, PortExchange.RECEIVED, PortExchange.RECEIVED]);
  });

  it("confirms nothing once the listener aborted the request", async function () {
    listener.onText = () => controller.abort();
    const sending = send();
    background().postMessage({ type: "text", text: "a" });
    await assert.rejects(sending, /aborted/);

    assert.deepStrictEqual(background().received, [request]);
  });

  it("closes the port after the end", async function () {
    const sending = send();
    background().postMessage({ type: "end" });
    await sending;

    assert.strictEqual(background().closed, true);
  });

  it("skips a malformed message", async function () {
    const sending = send();
    background().postMessage({ type: "text", text: 1 });
    background().postMessage({ type: "end" });
    await sending;

    assert.deepStrictEqual(listener.texts, []);
  });

  it("rejects on an error", async function () {
    const sending = send();
    background().postMessage({ type: "error" });

    await assert.rejects(sending, /couldn't complete the request/);
  });

  it("rejects when the port closes before the end", async function () {
    const sending = send();
    background().postMessage({ type: "status", status: 200 });
    background().disconnect();

    await assert.rejects(sending, /closed the connection/);
  });

  it("closes the port on abort", async function () {
    const sending = send();
    controller.abort();
    await assert.rejects(sending);

    assert.strictEqual(background().closed, true);
  });

  it("rejects on abort", async function () {
    const sending = send();
    controller.abort();

    await assert.rejects(sending, /aborted/);
  });

  it("opens no port when it is already aborted", async function () {
    controller.abort();
    const sending = send();
    await assert.rejects(sending);

    assert.deepStrictEqual(runtime.accepted, []);
  });

  it("rejects in a page that outlived its extension", async function () {
    runtime = new InvalidatedRuntime();

    const sending = send();

    await assert.rejects(sending, /context invalidated/);
  });
});
