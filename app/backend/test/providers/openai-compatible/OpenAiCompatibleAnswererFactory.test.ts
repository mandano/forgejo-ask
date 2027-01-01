import assert from "node:assert";
import { afterEach, describe, it } from "node:test";
import AnswerFailedError from "../../../src/ask/AnswerFailedError";
import type ModelEntryDto from "../../../src/models/ModelEntryDto";
import ChatChunkReader from "../../../src/providers/openai-compatible/ChatChunkReader";
import ChatContentReader from "../../../src/providers/openai-compatible/ChatContentReader";
import ChatErrorBodyNormalizer from "../../../src/providers/openai-compatible/ChatErrorBodyNormalizer";
import ChatErrorFetch from "../../../src/providers/openai-compatible/ChatErrorFetch";
import OpenAiCompatibleAnswererFactory from "../../../src/providers/openai-compatible/OpenAiCompatibleAnswererFactory";
import OpenAiErrorDetail from "../../../src/providers/openai-compatible/OpenAiErrorDetail";
import OpenAiStorePolicy from "../../../src/providers/openai-compatible/OpenAiStorePolicy";
import Logger from "../../logging/Logger";
import CreateModelEntry from "../../models/CreateModelEntry";
import ChatCompletionsServer from "./ChatCompletionsServer";
import CreateChatChunks from "./CreateChatChunks";
import CreateMistralChunks from "./CreateMistralChunks";

describe("OpenAiCompatibleAnswererFactory", function () {
  const createEntry = new CreateModelEntry();
  const prompt = { system: "system", turns: [{ role: "user" as const, text: "question" }] };
  const savedOrgId = process.env.OPENAI_ORG_ID;
  let server: ChatCompletionsServer | undefined;

  afterEach(async function () {
    await server?.stop();
    server = undefined;
    if (savedOrgId === undefined) {
      delete process.env.OPENAI_ORG_ID;
    } else {
      process.env.OPENAI_ORG_ID = savedOrgId;
    }
  });

  function factory(env: Record<string, string | undefined>, logger: Logger = new Logger()): OpenAiCompatibleAnswererFactory {
    const reader = new ChatChunkReader(new ChatContentReader());
    const errorFetch = new ChatErrorFetch(globalThis.fetch, new ChatErrorBodyNormalizer());
    return new OpenAiCompatibleAnswererFactory(env, new OpenAiStorePolicy(), reader, errorFetch, new OpenAiErrorDetail(), logger);
  }

  async function startServer(chunks: object[] = new CreateChatChunks().run(["answer"])): Promise<{ started: ChatCompletionsServer; baseUrl: string }> {
    const started = new ChatCompletionsServer(200, chunks);
    server = started;
    const baseUrl = await started.start();
    return { started, baseUrl };
  }

  async function ask(env: Record<string, string | undefined>, entry: ModelEntryDto): Promise<string[]> {
    const answerer = factory(env).create(entry);
    const texts: string[] = [];
    for await (const text of answerer.stream(prompt, new AbortController().signal)) {
      texts.push(text);
    }
    return texts;
  }

  it("answers through the entry's base URL", async function () {
    const { baseUrl } = await startServer();
    const entry = createEntry.run({ provider: "openai-compatible", baseUrl, keyEnv: "OPENAI_API_KEY" });

    const texts = await ask({ OPENAI_API_KEY: "sk-openai" }, entry);

    assert.deepStrictEqual(texts, ["answer"]);
  });

  it("answers with all of a reasoning model's text and none of its thinking", async function () {
    const chunks = new CreateMistralChunks().run();
    const { baseUrl } = await startServer(chunks);
    const entry = createEntry.run({ provider: "openai-compatible", baseUrl, keyEnv: undefined });

    const texts = await ask({}, entry);

    assert.strictEqual(texts.join(""), "This change makes the greeting configurable.");
  });

  it("fails an answer whose content it can't read instead of dropping it", async function () {
    const chunks = new CreateChatChunks().run([]);
    const unreadable = { choices: [{ index: 0, delta: { content: { text: "lost" } }, finish_reason: null }] };
    const { baseUrl } = await startServer([unreadable, ...chunks]);
    const entry = createEntry.run({ provider: "openai-compatible", baseUrl, keyEnv: undefined });

    await assert.rejects(ask({}, entry), AnswerFailedError);
  });

  it("sends the key from the entry's key variable", async function () {
    const { started, baseUrl } = await startServer();
    const entry = createEntry.run({ provider: "openai-compatible", baseUrl, keyEnv: "MISTRAL_KEY" });

    await ask({ MISTRAL_KEY: "sk-mistral" }, entry);

    assert.strictEqual(started.headers[0]?.authorization, "Bearer sk-mistral");
  });

  it("sends no other provider's key", async function () {
    const { started, baseUrl } = await startServer();
    const entry = createEntry.run({ provider: "openai-compatible", baseUrl, keyEnv: "OPENAI_API_KEY" });

    await ask({ OPENAI_API_KEY: "sk-openai", ANTHROPIC_API_KEY: "sk-ant" }, entry);

    const values = Object.values(started.headers[0] ?? {});
    assert.strictEqual(values.some(function (value: unknown): boolean {
      return String(value).includes("sk-ant");
    }), false);
  });

  it("sends no authorization header for an entry without a key", async function () {
    const { started, baseUrl } = await startServer();
    const entry = createEntry.run({ provider: "openai-compatible", baseUrl, keyEnv: undefined });

    await ask({}, entry);

    assert.strictEqual("authorization" in (started.headers[0] ?? {}), false);
  });

  it("sends no organization from the environment", async function () {
    process.env.OPENAI_ORG_ID = "org-from-env";
    const { started, baseUrl } = await startServer();
    const entry = createEntry.run({ provider: "openai-compatible", baseUrl, keyEnv: undefined });

    await ask({}, entry);

    assert.strictEqual("openai-organization" in (started.headers[0] ?? {}), false);
  });

  it("sends no store flag to a server other than OpenAI's", async function () {
    const { started, baseUrl } = await startServer();
    const entry = createEntry.run({ provider: "openai-compatible", baseUrl, keyEnv: undefined });

    await ask({}, entry);

    const body = started.bodies[0];
    if (typeof body !== "object" || body === null) {
      assert.fail("the server should have received a JSON body");
    }
    assert.strictEqual("store" in body, false);
  });

  it("logs the reason from an error body in Mistral's shape", async function () {
    const failing = new ChatCompletionsServer(402, [], { object: "error", message: "No credits left", type: "payment_required" });
    server = failing;
    const baseUrl = await failing.start();
    const entry = createEntry.run({ label: "Qwen", provider: "openai-compatible", baseUrl, keyEnv: undefined });
    const logger = new Logger();
    const answerer = factory({}, logger).create(entry);

    await assert.rejects(async function () {
      for await (const text of answerer.stream(prompt, new AbortController().signal)) {
        assert.fail(`no text expected, got ${text}`);
      }
    });

    assert.deepStrictEqual(logger.errors, ['"Qwen": the provider said: 402 No credits left']);
  });

  it("rejects an entry whose key variable is not set", function () {
    const entry = createEntry.run({ id: "gpt", provider: "openai-compatible", keyEnv: "OPENAI_API_KEY" });
    const used = factory({ OPENAI_API_KEY: "" });

    assert.throws(function () {
      used.create(entry);
    }, /Model "gpt": OPENAI_API_KEY must be set, in .env or the keyring/);
  });
});
