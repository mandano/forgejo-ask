import assert from "node:assert";
import { describe, it } from "node:test";
import ModelBaseUrlPolicy from "../../src/models/ModelBaseUrlPolicy";
import ModelEntryParser from "../../src/models/ModelEntryParser";
import ModelProviders from "../../src/models/ModelProviders";

const WHERE = "FORGEJO_ASK_MODELS entry 1";
const LOCAL = {
  id: "local",
  provider: "openai-compatible",
  model: "qwen3-coder",
  baseUrl: "http://localhost:11434/v1",
  keyEnv: null,
  retention: "local, nothing leaves this machine",
};

describe("ModelEntryParser", function () {
  const parser = new ModelEntryParser(new ModelProviders(), new ModelBaseUrlPolicy());

  it("fills in the anthropic defaults", function () {
    const entry = parser.parse({ id: "opus", provider: "anthropic", model: "claude-opus-5-5" }, WHERE);

    assert.deepStrictEqual(entry, {
      id: "opus",
      label: "claude-opus-5-5",
      provider: "anthropic",
      model: "claude-opus-5-5",
      effort: "high",
      baseUrl: undefined,
      keyEnv: "ANTHROPIC_API_KEY",
      retention: "Anthropic API",
    });
  });

  it("reads every field of a local entry", function () {
    const entry = parser.parse({ ...LOCAL, label: "Qwen (local)", effort: "low" }, WHERE);

    assert.deepStrictEqual(entry, {
      id: "local",
      label: "Qwen (local)",
      provider: "openai-compatible",
      model: "qwen3-coder",
      effort: "low",
      baseUrl: "http://localhost:11434/v1",
      keyEnv: undefined,
      retention: "local, nothing leaves this machine",
    });
  });

  it("sends no effort for an openai-compatible entry without one", function () {
    const entry = parser.parse(LOCAL, WHERE);

    assert.strictEqual(entry.effort, undefined);
  });

  it("reads the OpenAI key from OPENAI_API_KEY by default", function () {
    const entry = parser.parse({ id: "gpt", provider: "openai-compatible", model: "gpt-5", retention: "OpenAI API" }, WHERE);

    assert.strictEqual(entry.keyEnv, "OPENAI_API_KEY");
  });

  it("reads a named key variable", function () {
    const entry = parser.parse({ ...LOCAL, keyEnv: "MISTRAL_API_KEY" }, WHERE);

    assert.strictEqual(entry.keyEnv, "MISTRAL_API_KEY");
  });

  it("trims the text fields", function () {
    const entry = parser.parse({ ...LOCAL, model: "  qwen3-coder " }, WHERE);

    assert.strictEqual(entry.model, "qwen3-coder");
  });

  it("rejects an entry that is not an object", function () {
    assert.throws(function () {
      parser.parse(["opus"], WHERE);
    }, /FORGEJO_ASK_MODELS entry 1 must be an object/);
  });

  it("rejects an unknown field, naming it", function () {
    assert.throws(function () {
      parser.parse({ ...LOCAL, apiKey: "sk-secret" }, WHERE);
    }, /FORGEJO_ASK_MODELS entry 1 has an unknown field "apiKey"/);
  });

  it("does not quote the value of an unknown field", function () {
    assert.throws(function () {
      parser.parse({ ...LOCAL, apiKey: "sk-secret" }, WHERE);
    }, function (error: unknown): boolean {
      return error instanceof Error && !error.message.includes("sk-secret");
    });
  });

  it("requires an id", function () {
    assert.throws(function () {
      parser.parse({ provider: "anthropic", model: "claude-opus-5-5" }, WHERE);
    }, /entry 1: id must be set/);
  });

  it("rejects an id with a space", function () {
    assert.throws(function () {
      parser.parse({ ...LOCAL, id: "my model" }, WHERE);
    }, /entry 1: id must be letters, digits/);
  });

  it("accepts a Bedrock model name as id", function () {
    const entry = parser.parse({ id: "us.anthropic.claude-opus-5-5-v1:0", provider: "anthropic", model: "claude-opus-5-5" }, WHERE);

    assert.strictEqual(entry.id, "us.anthropic.claude-opus-5-5-v1:0");
  });

  it("rejects an unknown provider", function () {
    assert.throws(function () {
      parser.parse({ ...LOCAL, provider: "gemini" }, WHERE);
    }, /entry 1: provider must be one of anthropic, openai-compatible/);
  });

  it("requires a model", function () {
    assert.throws(function () {
      parser.parse({ id: "opus", provider: "anthropic" }, WHERE);
    }, /entry 1: model must be set/);
  });

  it("rejects a blank label", function () {
    assert.throws(function () {
      parser.parse({ ...LOCAL, label: " " }, WHERE);
    }, /entry 1: label must be a non-empty string/);
  });

  it("rejects a field that is not a string", function () {
    assert.throws(function () {
      parser.parse({ ...LOCAL, model: 3 }, WHERE);
    }, /entry 1: model must be a non-empty string/);
  });

  it("rejects an effort the anthropic provider doesn't know", function () {
    assert.throws(function () {
      parser.parse({ id: "opus", provider: "anthropic", model: "claude-opus-5-5", effort: "extreme" }, WHERE);
    }, /effort for provider anthropic must be one of low, medium, high, xhigh, max/);
  });

  it("rejects an effort the openai-compatible provider can't take", function () {
    assert.throws(function () {
      parser.parse({ ...LOCAL, effort: "max" }, WHERE);
    }, /effort for provider openai-compatible must be one of low, medium, high/);
  });

  it("checks the base URL", function () {
    assert.throws(function () {
      parser.parse({ ...LOCAL, baseUrl: "ftp://localhost/v1" }, WHERE);
    }, /entry 1: baseUrl must be an http\(s\) URL/);
  });

  it("rejects a key variable that is no variable name", function () {
    assert.throws(function () {
      parser.parse({ ...LOCAL, keyEnv: "sk-abc123" }, WHERE);
    }, /entry 1: keyEnv must be the name of an environment variable/);
  });

  it("rejects a key variable of the backend's own secrets", function () {
    assert.throws(function () {
      parser.parse({ ...LOCAL, keyEnv: "FORGEJO_ASK_SECRET" }, WHERE);
    }, /entry 1: keyEnv must not name a FORGEJO_ASK_ variable/);
  });

  it("requires a retention note for an openai-compatible entry", function () {
    assert.throws(function () {
      parser.parse({ id: "gpt", provider: "openai-compatible", model: "gpt-5" }, WHERE);
    }, /entry 1: retention must say where the data goes/);
  });

  it("requires a retention note for an anthropic entry with another base URL", function () {
    assert.throws(function () {
      parser.parse({ id: "opus", provider: "anthropic", model: "claude-opus-5-5", baseUrl: "https://proxy.example.org" }, WHERE);
    }, /entry 1: retention must say where the data goes/);
  });
});
