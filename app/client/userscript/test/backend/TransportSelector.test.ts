import assert from "node:assert";
import { describe, it } from "node:test";
import TransportSelector from "../../src/backend/TransportSelector";
import type TransportRequestDto from "../../src/backend/TransportRequestDto";
import StreamingTransport from "./StreamingTransport";
import TransportListener from "./TransportListener";

describe("TransportSelector", function () {
  const request: TransportRequestDto = { method: "POST", url: "http://127.0.0.1:8787/ask", headers: {}, body: "{}" };
  const signal = new AbortController().signal;

  it("uses fetch on an http page", async function () {
    const fetch = new StreamingTransport(200);
    const gm = new StreamingTransport(200);

    await new TransportSelector("http:", fetch, gm).send(request, new TransportListener(), signal);

    assert.deepStrictEqual([fetch.requests.length, gm.requests.length], [1, 0]);
  });

  it("uses GM_xmlhttpRequest for an http backend on an https page", async function () {
    const fetch = new StreamingTransport(200);
    const gm = new StreamingTransport(200);

    await new TransportSelector("https:", fetch, gm).send(request, new TransportListener(), signal);

    assert.deepStrictEqual([fetch.requests.length, gm.requests.length], [0, 1]);
  });
});
