import assert from "node:assert";
import { describe, it } from "node:test";
import ModelCatalog from "../../src/models/ModelCatalog";
import ModelCatalogSummary from "../../src/models/ModelCatalogSummary";
import CreateModelEntry from "./CreateModelEntry";

describe("ModelCatalogSummary", function () {
  const opus = new CreateModelEntry().run({ id: "opus" });
  const local = new CreateModelEntry().run({
    id: "local",
    provider: "openai-compatible",
    model: "qwen3-coder",
    effort: undefined,
    baseUrl: "http://localhost:11434/v1",
    keyEnv: "LOCAL_KEY",
  });

  it("lists ids, providers, models and efforts, and the default", function () {
    const catalog = new ModelCatalog([opus], "opus");

    const summary = new ModelCatalogSummary().describe(catalog);

    assert.strictEqual(summary, "models opus (anthropic, claude-opus-5-5, effort high) (default opus)");
  });

  it("names only the host of a base URL", function () {
    const catalog = new ModelCatalog([opus, local], "local");

    const summary = new ModelCatalogSummary().describe(catalog);

    assert.strictEqual(summary, "models opus (anthropic, claude-opus-5-5, effort high), local (openai-compatible, qwen3-coder, at localhost:11434) (default local)");
  });

  it("does not name the key variable", function () {
    const catalog = new ModelCatalog([local], "local");

    const summary = new ModelCatalogSummary().describe(catalog);

    assert.ok(!summary.includes("LOCAL_KEY"));
  });
});
