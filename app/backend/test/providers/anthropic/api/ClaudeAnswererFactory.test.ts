import assert from "node:assert";
import { afterEach, describe, it } from "node:test";
import ClaudeAnswererFactory from "../../../../src/providers/anthropic/api/ClaudeAnswererFactory";
import CreateModelEntry from "../../../models/CreateModelEntry";
import ClaudeApiServer from "./ClaudeApiServer";
import CreateStreamEvents from "./CreateStreamEvents";

describe("ClaudeAnswererFactory", function () {
  const createEntry = new CreateModelEntry();
  const prompt = { system: "system", turns: [{ role: "user" as const, text: "question" }] };
  let server: ClaudeApiServer | undefined;

  afterEach(async function () {
    await server?.stop();
    server = undefined;
  });

  it("sends the key from the entry's key variable to the entry's base URL", async function () {
    const events = new CreateStreamEvents().run(["answer"]);
    const started = new ClaudeApiServer(200, events);
    server = started;
    const baseUrl = await started.start();
    const entry = createEntry.run({ baseUrl, keyEnv: "WORK_ANTHROPIC_KEY" });
    const answerer = new ClaudeAnswererFactory({ WORK_ANTHROPIC_KEY: "sk-work" }).create(entry);

    const texts: string[] = [];
    for await (const text of answerer.stream(prompt, new AbortController().signal)) {
      texts.push(text);
    }

    assert.strictEqual(started.headers[0]?.authorization, "Bearer sk-work");
  });

  it("rejects an entry whose key variable is not set", function () {
    const entry = createEntry.run({ id: "work", keyEnv: "WORK_ANTHROPIC_KEY" });
    const factory = new ClaudeAnswererFactory({ WORK_ANTHROPIC_KEY: "" });

    assert.throws(function () {
      factory.create(entry);
    }, /Model "work": WORK_ANTHROPIC_KEY must be set, in .env or the keyring/);
  });

  it("rejects an unset ANTHROPIC_API_KEY", function () {
    const entry = createEntry.run({ id: "opus", keyEnv: "ANTHROPIC_API_KEY" });
    const factory = new ClaudeAnswererFactory({});

    assert.throws(function () {
      factory.create(entry);
    }, /Model "opus": ANTHROPIC_API_KEY must be set, in .env or the keyring/);
  });

  it("rejects an empty ANTHROPIC_API_KEY", function () {
    const entry = createEntry.run({ id: "opus", keyEnv: "ANTHROPIC_API_KEY" });
    const factory = new ClaudeAnswererFactory({ ANTHROPIC_API_KEY: "" });

    assert.throws(function () {
      factory.create(entry);
    }, /Model "opus": ANTHROPIC_API_KEY must be set/);
  });

  it("rejects an entry without a key variable", function () {
    const entry = createEntry.run({ id: "proxy", keyEnv: undefined });
    const factory = new ClaudeAnswererFactory({});

    assert.throws(function () {
      factory.create(entry);
    }, /Model "proxy": the anthropic provider needs a key variable/);
  });
});
