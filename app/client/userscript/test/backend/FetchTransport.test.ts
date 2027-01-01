import assert from "node:assert";
import { describe, it } from "node:test";
import FetchTransport from "../../src/backend/FetchTransport";
import StreamTextReader from "../../src/backend/StreamTextReader";
import type TransportRequestDto from "../../src/backend/TransportRequestDto";
import TransportListener from "./TransportListener";

class Fetch {
  public readonly calls: { url: string; init: RequestInit | undefined }[] = [];

  public constructor(private readonly _response: Response) {}

  public async run(url: string | URL | Request, init?: RequestInit): Promise<Response> {
    this.calls.push({ url: String(url), init });
    return this._response;
  }
}

function streamOf(...parts: Uint8Array[]): ReadableStream<Uint8Array> {
  return new ReadableStream({
    start(controller): void {
      for (const part of parts) {
        controller.enqueue(part);
      }
      controller.close();
    },
  });
}

describe("FetchTransport", function () {
  const request: TransportRequestDto = { method: "POST", url: "http://127.0.0.1:8787/ask", headers: { a: "b" }, body: "{}" };
  const signal = new AbortController().signal;
  const reader = new StreamTextReader();

  it("reports the status", async function () {
    const fake = new Fetch(new Response("x", { status: 401 }));
    const listener = new TransportListener();

    await new FetchTransport((url, init) => fake.run(url, init), reader).send(request, listener, signal);

    assert.deepStrictEqual(listener.statuses, [401]);
  });

  it("posts the body and headers", async function () {
    const fake = new Fetch(new Response(""));

    await new FetchTransport((url, init) => fake.run(url, init), reader).send(request, new TransportListener(), signal);

    const call = fake.calls[0];
    if (call === undefined || call.init === undefined) {
      assert.fail("fetch should have been called with options");
    }
    assert.deepStrictEqual([call.url, call.init.method, call.init.body], [request.url, "POST", "{}"]);
  });

  it("sends a GET without a body", async function () {
    const fake = new Fetch(new Response(""));
    const get: TransportRequestDto = { method: "GET", url: "http://127.0.0.1:8787/capabilities", headers: {} };

    await new FetchTransport((url, init) => fake.run(url, init), reader).send(get, new TransportListener(), signal);

    const call = fake.calls[0];
    if (call === undefined || call.init === undefined) {
      assert.fail("fetch should have been called with options");
    }
    assert.deepStrictEqual([call.init.method, call.init.body], ["GET", undefined]);
  });

  it("decodes a character split across chunks", async function () {
    const bytes = new TextEncoder().encode("ä");
    const body = streamOf(bytes.subarray(0, 1), bytes.subarray(1));
    const fake = new Fetch(new Response(body));
    const listener = new TransportListener();

    await new FetchTransport((url, init) => fake.run(url, init), reader).send(request, listener, signal);

    assert.strictEqual(listener.texts.join(""), "ä");
  });
});
