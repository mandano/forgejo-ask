import assert from "node:assert";
import { describe, it } from "node:test";
import CreateModelCatalogLoader from "./CreateModelCatalogLoader";

const OPUS = { id: "opus", provider: "anthropic", model: "claude-opus-5-5" };
const LOCAL = {
  id: "local",
  provider: "openai-compatible",
  model: "qwen3-coder",
  baseUrl: "http://localhost:11434/v1",
  keyEnv: null,
  retention: "local, nothing leaves this machine",
};
const TWO_MODELS = JSON.stringify([OPUS, LOCAL]);

describe("ModelCatalogLoader", function () {
  const loader = new CreateModelCatalogLoader().run();

  it("falls back to one claude-opus-5-5 entry", function () {
    const catalog = loader.load({});

    assert.deepStrictEqual(catalog.entries, [{
      id: "claude-opus-5-5",
      label: "claude-opus-5-5",
      provider: "anthropic",
      model: "claude-opus-5-5",
      effort: "high",
      baseUrl: undefined,
      keyEnv: "ANTHROPIC_API_KEY",
      retention: "Anthropic API",
    }]);
  });

  it("builds the fallback entry from FORGEJO_ASK_MODEL", function () {
    const catalog = loader.load({ FORGEJO_ASK_MODEL: "claude-sonnet-5-5" });

    assert.strictEqual(catalog.defaultEntry.id, "claude-sonnet-5-5");
  });

  it("builds the fallback entry with FORGEJO_ASK_EFFORT", function () {
    const catalog = loader.load({ FORGEJO_ASK_EFFORT: "max" });

    assert.strictEqual(catalog.defaultEntry.effort, "max");
  });

  it("rejects an unknown FORGEJO_ASK_EFFORT", function () {
    assert.throws(function () {
      loader.load({ FORGEJO_ASK_EFFORT: "extreme" });
    }, /FORGEJO_ASK_MODEL \/ FORGEJO_ASK_EFFORT: effort for provider anthropic must be one of/);
  });

  it("treats a blank list like no list", function () {
    const catalog = loader.load({ FORGEJO_ASK_MODELS: "  " });

    assert.strictEqual(catalog.defaultEntry.id, "claude-opus-5-5");
  });

  it("reads the listed entries in order", function () {
    const catalog = loader.load({ FORGEJO_ASK_MODELS: TWO_MODELS });

    const ids: string[] = [];
    for (const entry of catalog.entries) {
      ids.push(entry.id);
    }
    assert.deepStrictEqual(ids, ["opus", "local"]);
  });

  it("uses the first listed entry as the default", function () {
    const catalog = loader.load({ FORGEJO_ASK_MODELS: TWO_MODELS });

    assert.strictEqual(catalog.defaultEntry.id, "opus");
  });

  it("reads the default model", function () {
    const catalog = loader.load({ FORGEJO_ASK_MODELS: TWO_MODELS, FORGEJO_ASK_DEFAULT_MODEL: "local" });

    assert.strictEqual(catalog.defaultEntry.id, "local");
  });

  it("rejects a default model that is not listed", function () {
    assert.throws(function () {
      loader.load({ FORGEJO_ASK_MODELS: TWO_MODELS, FORGEJO_ASK_DEFAULT_MODEL: "gpt" });
    }, /FORGEJO_ASK_DEFAULT_MODEL "gpt" must be one of the model ids \(opus, local\)/);
  });

  it("rejects a default model that differs from the fallback entry", function () {
    assert.throws(function () {
      loader.load({ FORGEJO_ASK_DEFAULT_MODEL: "local" });
    }, /FORGEJO_ASK_DEFAULT_MODEL "local"/);
  });

  it("rejects FORGEJO_ASK_MODEL next to a list", function () {
    assert.throws(function () {
      loader.load({ FORGEJO_ASK_MODELS: TWO_MODELS, FORGEJO_ASK_MODEL: "claude-sonnet-5-5" });
    }, /FORGEJO_ASK_MODEL and FORGEJO_ASK_EFFORT only apply without FORGEJO_ASK_MODELS/);
  });

  it("rejects FORGEJO_ASK_EFFORT next to a list", function () {
    assert.throws(function () {
      loader.load({ FORGEJO_ASK_MODELS: TWO_MODELS, FORGEJO_ASK_EFFORT: "low" });
    }, /FORGEJO_ASK_MODEL and FORGEJO_ASK_EFFORT only apply without FORGEJO_ASK_MODELS/);
  });

  it("rejects a list that is not JSON", function () {
    assert.throws(function () {
      loader.load({ FORGEJO_ASK_MODELS: "[{id: opus}]" });
    }, /FORGEJO_ASK_MODELS is not valid JSON/);
  });

  it("does not quote broken JSON, which may hold a key", function () {
    assert.throws(function () {
      loader.load({ FORGEJO_ASK_MODELS: "[{\"apiKey\": sk-secret}]" });
    }, function (error: unknown): boolean {
      return error instanceof Error && !error.message.includes("sk-secret");
    });
  });

  it("rejects JSON that is not a list", function () {
    assert.throws(function () {
      loader.load({ FORGEJO_ASK_MODELS: JSON.stringify(OPUS) });
    }, /FORGEJO_ASK_MODELS must be a JSON list with at least one entry/);
  });

  it("rejects an empty list", function () {
    assert.throws(function () {
      loader.load({ FORGEJO_ASK_MODELS: "[]" });
    }, /FORGEJO_ASK_MODELS must be a JSON list with at least one entry/);
  });

  it("names the position of a broken entry", function () {
    const list = JSON.stringify([OPUS, { ...LOCAL, provider: "gemini" }]);

    assert.throws(function () {
      loader.load({ FORGEJO_ASK_MODELS: list });
    }, /FORGEJO_ASK_MODELS entry 2: provider must be one of/);
  });

  it("rejects an id listed twice", function () {
    const list = JSON.stringify([OPUS, { ...LOCAL, id: "opus" }]);

    assert.throws(function () {
      loader.load({ FORGEJO_ASK_MODELS: list });
    }, /FORGEJO_ASK_MODELS lists the id "opus" twice/);
  });
});
