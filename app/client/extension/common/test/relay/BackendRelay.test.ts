import assert from "node:assert";
import { beforeEach, describe, it } from "node:test";
import { setImmediate } from "node:timers/promises";
import type StreamingTransportInterface from "userscript/backend/StreamingTransportInterface";
import type TransportRequestDto from "userscript/backend/TransportRequestDto";
import StreamingTransport from "userscript/test/backend/StreamingTransport";
import TransportListener from "userscript/test/backend/TransportListener";
import BackendRelay from "../../src/relay/BackendRelay";
import BackendUrlPolicy from "../../src/relay/BackendUrlPolicy";
import LoopbackUrlPolicy from "../../src/relay/LoopbackUrlPolicy";
import PortTransport from "../../src/relay/PortTransport";
import RelayMessageGuard from "../../src/relay/RelayMessageGuard";
import RelayPort from "../../src/relay/RelayPort";
import RelayRequestGuard from "../../src/relay/RelayRequestGuard";
import type Port from "../browser/Port";
import Runtime from "../browser/Runtime";
import BackendAddress from "./BackendAddress";
import OpenTransport from "./OpenTransport";

describe("BackendRelay", function () {
  const request: TransportRequestDto = { method: "POST", url: "http://127.0.0.1:8787/v1/questions", headers: { a: "b" }, body: "{}" };
  let runtime: Runtime;

  beforeEach(function () {
    runtime = new Runtime();
  });

  function start(transport: StreamingTransportInterface): void {
    const urls = new BackendUrlPolicy(new LoopbackUrlPolicy(), new BackendAddress(BackendAddress.URL));
    const guard = new RelayRequestGuard(urls);
    new BackendRelay(runtime, guard, transport).start();
  }

  /** Opens a port as a page of the extension and posts `message`; resolves when the relay has answered. */
  async function post(message: unknown): Promise<Port> {
    const page = runtime.connect({ name: RelayPort.NAME });
    page.postMessage(message);
    await setImmediate();
    return page;
  }

  it("sends the request to the backend", async function () {
    const transport = new StreamingTransport(200);
    start(transport);

    await post(request);

    assert.deepStrictEqual(transport.requests, [request]);
  });

  it("answers with the status, the pieces of the body and the end", async function () {
    start(new StreamingTransport(200, ["a", "b"]));

    const page = await post(request);

    assert.deepStrictEqual(page.received, [{ type: "status", status: 200 }, { type: "text", text: "a" }, { type: "text", text: "b" }, { type: "end" }]);
  });

  it("passes a piece on before the response ends", async function () {
    const transport = new OpenTransport();
    start(transport);
    const page = await post(request);

    transport.listener?.onText("a");

    assert.deepStrictEqual(page.received, [{ type: "text", text: "a" }]);
  });

  it("answers with an error when the backend can't be reached", async function () {
    start(new StreamingTransport(undefined));

    const page = await post(request);

    assert.deepStrictEqual(page.received, [{ type: "error" }]);
  });

  it("aborts the request when the page closes the port", async function () {
    const transport = new OpenTransport();
    start(transport);
    const page = await post(request);

    page.disconnect();
    await setImmediate();

    if (transport.signal === undefined) {
      assert.fail("the request should have been sent");
    }
    assert.strictEqual(transport.signal.aborted, true);
  });

  it("drops a piece that arrives after the page closed the port", async function () {
    const transport = new OpenTransport();
    start(transport);
    const page = await post(request);
    page.disconnect();

    transport.listener?.onText("late");

    assert.deepStrictEqual(page.received, []);
  });

  it("answers a refused request with an error", async function () {
    start(new StreamingTransport(200));

    const page = await post({ ...request, url: "http://192.168.1.1/" });

    assert.deepStrictEqual(page.received, [{ type: "error" }]);
  });

  it("doesn't send a refused request", async function () {
    const transport = new StreamingTransport(200);
    start(transport);

    await post({ ...request, url: "http://192.168.1.1/" });

    assert.deepStrictEqual(transport.requests, []);
  });

  it("doesn't send a request to another service on this machine", async function () {
    const transport = new StreamingTransport(200);
    start(transport);

    await post({ ...request, url: "http://127.0.0.1:3000/v1/questions" });

    assert.deepStrictEqual(transport.requests, []);
  });

  it("sends only one request per port", async function () {
    const transport = new StreamingTransport(200);
    start(transport);
    const page = await post(request);

    page.postMessage(request);
    await setImmediate();

    assert.strictEqual(transport.requests.length, 1);
  });

  for (const senderId of ["another-extension", undefined]) {
    it(`closes a port from the sender ${senderId}`, function () {
      start(new StreamingTransport(200));

      const page = runtime.connectAs(RelayPort.NAME, senderId);

      assert.strictEqual(page.closed, true);
    });
  }

  it("ignores a port with another name", async function () {
    const transport = new StreamingTransport(200);
    start(transport);

    const page = runtime.connect({ name: "other" });
    page.postMessage(request);
    await setImmediate();

    assert.deepStrictEqual(transport.requests, []);
  });

  it("streams a response to the page's transport", async function () {
    start(new StreamingTransport(200, ["a", "b"]));
    const listener = new TransportListener();
    const page = new PortTransport(runtime, new RelayMessageGuard());

    await page.send(request, listener, new AbortController().signal);

    assert.deepStrictEqual([listener.statuses, listener.texts], [[200], ["a", "b"]]);
  });
});
