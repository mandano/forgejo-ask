import assert from "node:assert";
import { describe, it } from "node:test";
import ChatErrorBodyNormalizer from "../../../src/providers/openai-compatible/ChatErrorBodyNormalizer";
import ChatErrorFetch from "../../../src/providers/openai-compatible/ChatErrorFetch";

describe("ChatErrorFetch", function () {
  function errorFetch(response: Response): ChatErrorFetch {
    async function fetch(): Promise<Response> {
      return response;
    }

    return new ChatErrorFetch(fetch, new ChatErrorBodyNormalizer());
  }

  it("passes a successful response through", async function () {
    const response = new Response("data: [DONE]\n\n", { status: 200 });

    const result = await errorFetch(response).fetch("http://server/v1/chat/completions");

    assert.strictEqual(result, response);
  });

  it("puts an error body in OpenAI's shape", async function () {
    const response = new Response('{"message":"No credits left"}', { status: 402 });

    const result = await errorFetch(response).fetch("http://server/v1/chat/completions");

    assert.strictEqual(await result.text(), '{"error":{"message":"No credits left"}}');
  });

  it("keeps the status of an error", async function () {
    const response = new Response('{"message":"No credits left"}', { status: 402 });

    const result = await errorFetch(response).fetch("http://server/v1/chat/completions");

    assert.strictEqual(result.status, 402);
  });

  it("keeps an error body it can't put in OpenAI's shape", async function () {
    const response = new Response("Bad Gateway", { status: 502 });

    const result = await errorFetch(response).fetch("http://server/v1/chat/completions");

    assert.strictEqual(await result.text(), "Bad Gateway");
  });

  it("drops the old length of a rewritten body", async function () {
    const headers = { "content-length": "29", "x-request-id": "req-1" };
    const response = new Response('{"message":"No credits left"}', { status: 402, headers });

    const result = await errorFetch(response).fetch("http://server/v1/chat/completions");

    assert.deepStrictEqual([result.headers.get("content-length"), result.headers.get("x-request-id")], [null, "req-1"]);
  });
});
