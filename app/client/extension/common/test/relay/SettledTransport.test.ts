import assert from "node:assert";
import { describe, it } from "node:test";
import type TransportRequestDto from "userscript/backend/TransportRequestDto";
import StreamingTransport from "userscript/test/backend/StreamingTransport";
import TransportListener from "userscript/test/backend/TransportListener";
import SettledTransport from "../../src/relay/SettledTransport";
import ExtensionValueStore from "../../src/storage/ExtensionValueStore";
import StorageArea from "../browser/StorageArea";

describe("SettledTransport", function () {
  const request: TransportRequestDto = { method: "GET", url: "http://localhost:9000/v1/cache", headers: {} };
  const signal = new AbortController().signal;

  it("sends the request", async function () {
    const inner = new StreamingTransport(200);
    const transport = new SettledTransport(new ExtensionValueStore(new StorageArea()), inner);

    await transport.send(request, new TransportListener(), signal);

    assert.deepStrictEqual(inner.requests, [request]);
  });

  it("hands the response to the listener", async function () {
    const listener = new TransportListener();
    const transport = new SettledTransport(new ExtensionValueStore(new StorageArea()), new StreamingTransport(200, ["a"]));

    await transport.send(request, listener, signal);

    assert.deepStrictEqual([listener.statuses, listener.texts], [[200], ["a"]]);
  });

  it("waits for a write that is under way", async function () {
    const values = new ExtensionValueStore(new StorageArea());
    const inner = new StreamingTransport(200);
    const transport = new SettledTransport(values, inner);
    values.set("backendUrl", "http://localhost:9000");

    const sending = transport.send(request, new TransportListener(), signal);
    await Promise.resolve();
    const sentBeforeTheWrite = inner.requests.length;
    await sending;

    assert.deepStrictEqual([sentBeforeTheWrite, inner.requests.length], [0, 1]);
  });
});
