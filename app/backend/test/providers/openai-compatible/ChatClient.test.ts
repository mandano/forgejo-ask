import assert from "node:assert";
import { afterEach, describe, it } from "node:test";
import OpenAI from "openai";
import ChatChunkReader from "../../../src/providers/openai-compatible/ChatChunkReader";
import ChatClient from "../../../src/providers/openai-compatible/ChatClient";
import ChatContentReader from "../../../src/providers/openai-compatible/ChatContentReader";
import type ChatRequestDto from "../../../src/providers/openai-compatible/ChatRequestDto";
import ChatCompletionsServer from "./ChatCompletionsServer";
import CreateChatChunks from "./CreateChatChunks";

describe("ChatClient", function () {
  const createChunks = new CreateChatChunks();
  const baseRequest: ChatRequestDto = {
    model: "qwen3-coder",
    messages: [{ role: "user", content: "question" }],
    reasoningEffort: undefined,
    store: undefined,
  };
  let server: ChatCompletionsServer | undefined;

  afterEach(async function () {
    await server?.stop();
    server = undefined;
  });

  async function send(started: ChatCompletionsServer, request: ChatRequestDto = baseRequest): Promise<unknown[]> {
    server = started;
    const baseURL = await started.start();
    const sdk = new OpenAI({ apiKey: "test-key", baseURL, maxRetries: 0, organization: null, project: null });
    const reader = new ChatChunkReader(new ChatContentReader());
    const client = new ChatClient(sdk, reader);
    const chunks: unknown[] = [];
    for await (const chunk of client.stream(request, new AbortController().signal)) {
      chunks.push(chunk);
    }
    return chunks;
  }

  function sentBody(started: ChatCompletionsServer): object {
    const body = started.bodies[0];
    if (typeof body !== "object" || body === null) {
      assert.fail("the server should have received a JSON body");
    }
    return body;
  }

  it("yields the chunks it reads", async function () {
    const chunks = await send(new ChatCompletionsServer(200, createChunks.run(["Hi"])));

    assert.deepStrictEqual(chunks, [
      { text: "Hi", finishReason: undefined },
      { text: undefined, finishReason: "stop" },
    ]);
  });

  it("posts a streamed request to the chat completions path", async function () {
    const started = new ChatCompletionsServer(200, createChunks.run([]));

    await send(started);

    assert.deepStrictEqual([started.paths[0], Reflect.get(sentBody(started), "stream")], ["/v1/chat/completions", true]);
  });

  it("sends the model and the messages", async function () {
    const started = new ChatCompletionsServer(200, createChunks.run([]));

    await send(started);

    const body = sentBody(started);
    assert.deepStrictEqual([Reflect.get(body, "model"), Reflect.get(body, "messages")], ["qwen3-coder", [{ role: "user", content: "question" }]]);
  });

  it("sends the reasoning effort when there is one", async function () {
    const started = new ChatCompletionsServer(200, createChunks.run([]));

    await send(started, { ...baseRequest, reasoningEffort: "medium" });

    assert.strictEqual(Reflect.get(sentBody(started), "reasoning_effort"), "medium");
  });

  it("sends no reasoning effort without one", async function () {
    const started = new ChatCompletionsServer(200, createChunks.run([]));

    await send(started);

    assert.strictEqual("reasoning_effort" in sentBody(started), false);
  });

  it("sends the store flag when there is one", async function () {
    const started = new ChatCompletionsServer(200, createChunks.run([]));

    await send(started, { ...baseRequest, store: false });

    assert.strictEqual(Reflect.get(sentBody(started), "store"), false);
  });

  it("sends no store flag without one", async function () {
    const started = new ChatCompletionsServer(200, createChunks.run([]));

    await send(started);

    assert.strictEqual("store" in sentBody(started), false);
  });

  it("rejects with the SDK's error on a failed request", async function () {
    const started = new ChatCompletionsServer(401, []);

    await assert.rejects(send(started), OpenAI.AuthenticationError);
  });
});
