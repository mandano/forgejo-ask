import assert from "node:assert";
import { describe, it } from "node:test";
import OpenAI from "openai";
import AnswerFailedError from "../../../src/ask/AnswerFailedError";
import AnswerRefusedError from "../../../src/ask/AnswerRefusedError";
import type PromptDto from "../../../src/ask/PromptDto";
import type ChatChunkDto from "../../../src/providers/openai-compatible/ChatChunkDto";
import type ChatRequestDto from "../../../src/providers/openai-compatible/ChatRequestDto";
import OpenAiCompatibleAnswerer from "../../../src/providers/openai-compatible/OpenAiCompatibleAnswerer";
import CreateModelEntry from "../../models/CreateModelEntry";
import ChatClient from "./ChatClient";
import CreateOpenAiErrorMapper from "./CreateOpenAiErrorMapper";

describe("OpenAiCompatibleAnswerer", function () {
  const prompt: PromptDto = {
    system: "system text",
    turns: [
      { role: "user", text: "first" },
      { role: "assistant", text: "answer" },
      { role: "user", text: "second" },
    ],
  };
  const entry = new CreateModelEntry().run({ id: "local", label: "Qwen", provider: "openai-compatible", model: "qwen3-coder", effort: "low" });
  const finished: ChatChunkDto = { text: undefined, finishReason: "stop" };

  function answerer(client: ChatClient, disableStore = false): OpenAiCompatibleAnswerer {
    const errorMapper = new CreateOpenAiErrorMapper().run("OPENAI_API_KEY");
    return new OpenAiCompatibleAnswerer(client, entry, errorMapper, disableStore);
  }

  async function collect(used: OpenAiCompatibleAnswerer): Promise<string[]> {
    const texts: string[] = [];
    for await (const text of used.stream(prompt, new AbortController().signal)) {
      texts.push(text);
    }
    return texts;
  }

  function sentRequest(client: ChatClient): ChatRequestDto {
    const request = client.requests[0];
    if (request === undefined) {
      assert.fail("the client should have received a request");
    }
    return request;
  }

  it("yields the text deltas", async function () {
    const client = new ChatClient([{ text: "Hel", finishReason: undefined }, { text: "lo", finishReason: undefined }, finished]);

    const texts = await collect(answerer(client));

    assert.deepStrictEqual(texts, ["Hel", "lo"]);
  });

  it("sends the system prompt first, then the turns", async function () {
    const client = new ChatClient([{ text: "x", finishReason: "stop" }]);

    await collect(answerer(client));

    assert.deepStrictEqual(sentRequest(client).messages, [
      { role: "system", content: "system text" },
      { role: "user", content: "first" },
      { role: "assistant", content: "answer" },
      { role: "user", content: "second" },
    ]);
  });

  it("uses the entry's model", async function () {
    const client = new ChatClient([{ text: "x", finishReason: "stop" }]);

    await collect(answerer(client));

    assert.strictEqual(sentRequest(client).model, "qwen3-coder");
  });

  it("uses the entry's effort as reasoning effort", async function () {
    const client = new ChatClient([{ text: "x", finishReason: "stop" }]);

    await collect(answerer(client));

    assert.strictEqual(sentRequest(client).reasoningEffort, "low");
  });

  it("asks an endpoint that takes it not to store the conversation", async function () {
    const client = new ChatClient([{ text: "x", finishReason: "stop" }]);

    await collect(answerer(client, true));

    assert.strictEqual(sentRequest(client).store, false);
  });

  it("sends no store flag to other endpoints", async function () {
    const client = new ChatClient([{ text: "x", finishReason: "stop" }]);

    await collect(answerer(client, false));

    assert.strictEqual(sentRequest(client).store, undefined);
  });

  it("rejects with AnswerRefusedError when the content filter stops the answer", async function () {
    const client = new ChatClient([{ text: "partial", finishReason: undefined }, { text: undefined, finishReason: "content_filter" }]);

    await assert.rejects(collect(answerer(client)), AnswerRefusedError);
  });

  it("fails when the stream ends without a finish reason", async function () {
    const client = new ChatClient([{ text: "partial", finishReason: undefined }]);

    await assert.rejects(collect(answerer(client)), function (error: unknown): boolean {
      return error instanceof AnswerFailedError && error.message === 'The API for "Qwen" stopped before the answer was finished.';
    });
  });

  it("fails when the answer is empty", async function () {
    const client = new ChatClient([finished]);

    await assert.rejects(collect(answerer(client)), function (error: unknown): boolean {
      return error instanceof AnswerFailedError && error.message === 'The API for "Qwen" sent an empty answer.';
    });
  });

  it("maps an SDK error to AnswerFailedError", async function () {
    const failure = OpenAI.APIError.generate(429, { error: { message: "slow down" } }, "slow down", new Headers());
    const client = new ChatClient([], failure);

    await assert.rejects(collect(answerer(client)), AnswerFailedError);
  });
});
