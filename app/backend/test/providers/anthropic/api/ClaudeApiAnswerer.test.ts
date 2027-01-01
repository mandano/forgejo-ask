import Anthropic from "@anthropic-ai/sdk";
import assert from "node:assert";
import { afterEach, describe, it } from "node:test";
import AnswerFailedError from "../../../../src/ask/AnswerFailedError";
import AnswerRefusedError from "../../../../src/ask/AnswerRefusedError";
import type PromptDto from "../../../../src/ask/PromptDto";
import type ModelEntryDto from "../../../../src/models/ModelEntryDto";
import ClaudeApiAnswerer from "../../../../src/providers/anthropic/api/ClaudeApiAnswerer";
import ClaudeErrorMapper from "../../../../src/providers/anthropic/api/ClaudeErrorMapper";
import CreateModelEntry from "../../../models/CreateModelEntry";
import ClaudeApiServer from "./ClaudeApiServer";
import CreateStreamEvents from "./CreateStreamEvents";

describe("ClaudeApiAnswerer", function () {
  const prompt: PromptDto = {
    system: "system text",
    turns: [{ role: "user", text: "question" }],
  };
  const createEvents = new CreateStreamEvents();
  let server: ClaudeApiServer | undefined;

  afterEach(async function () {
    await server?.stop();
    server = undefined;
  });

  const createEntry = new CreateModelEntry();

  async function answererFor(started: ClaudeApiServer, entry: ModelEntryDto = createEntry.run()): Promise<ClaudeApiAnswerer> {
    server = started;
    const baseURL = await started.start();
    const client = new Anthropic({ apiKey: "test-key", baseURL, maxRetries: 0 });
    return new ClaudeApiAnswerer(client, entry, new ClaudeErrorMapper("ANTHROPIC_API_KEY"));
  }

  async function collect(answerer: ClaudeApiAnswerer): Promise<string[]> {
    const texts: string[] = [];
    const signal = new AbortController().signal;
    for await (const text of answerer.stream(prompt, signal)) {
      texts.push(text);
    }
    return texts;
  }

  function sentBody(started: ClaudeApiServer): object {
    const body = started.bodies[0];
    if (typeof body !== "object" || body === null) {
      assert.fail("the API should have received a JSON body");
    }
    return body;
  }

  it("yields the text deltas", async function () {
    const events = createEvents.run(["Hel", "lo"]);
    const answerer = await answererFor(new ClaudeApiServer(200, events));

    const texts = await collect(answerer);

    assert.deepStrictEqual(texts, ["Hel", "lo"]);
  });

  it("sends the system prompt and turns", async function () {
    const started = new ClaudeApiServer(200, createEvents.run([]));
    const answerer = await answererFor(started);

    await collect(answerer);

    const body = sentBody(started);
    assert.strictEqual(Reflect.get(body, "system"), "system text");
    assert.deepStrictEqual(Reflect.get(body, "messages"), [{ role: "user", content: "question" }]);
  });

  it("uses the entry's model", async function () {
    const started = new ClaudeApiServer(200, createEvents.run([]));
    const entry = createEntry.run({ model: "claude-sonnet-5-5" });
    const answerer = await answererFor(started, entry);

    await collect(answerer);

    const body = sentBody(started);
    assert.strictEqual(Reflect.get(body, "model"), "claude-sonnet-5-5");
  });

  it("uses the entry's effort", async function () {
    const started = new ClaudeApiServer(200, createEvents.run([]));
    const entry = createEntry.run({ effort: "medium" });
    const answerer = await answererFor(started, entry);

    await collect(answerer);

    const body = sentBody(started);
    assert.deepStrictEqual(Reflect.get(body, "output_config"), { effort: "medium" });
  });

  it("sends no effort for an entry without one", async function () {
    const started = new ClaudeApiServer(200, createEvents.run([]));
    const entry = createEntry.run({ effort: undefined });
    const answerer = await answererFor(started, entry);

    await collect(answerer);

    const body = sentBody(started);
    assert.strictEqual("output_config" in body, false);
  });

  it("enables server-side fallbacks", async function () {
    const started = new ClaudeApiServer(200, createEvents.run([]));
    const answerer = await answererFor(started);

    await collect(answerer);

    const body = sentBody(started);
    assert.strictEqual(Reflect.get(body, "fallbacks"), "default");
    assert.match(String(started.headers[0]?.["anthropic-beta"]), /server-side-fallback-2026-07-01/);
  });

  it("rejects with AnswerRefusedError on a refusal", async function () {
    const events = createEvents.run(["partial"], "refusal");
    const answerer = await answererFor(new ClaudeApiServer(200, events));

    await assert.rejects(collect(answerer), AnswerRefusedError);
  });

  it("maps an API error to AnswerFailedError", async function () {
    const answerer = await answererFor(new ClaudeApiServer(429, []));

    await assert.rejects(collect(answerer), AnswerFailedError);
  });
});
