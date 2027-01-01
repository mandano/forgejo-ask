import assert from "node:assert";
import { describe, it } from "node:test";
import ModelCatalog from "../../src/models/ModelCatalog";
import CreateModelEntry from "./CreateModelEntry";

describe("ModelCatalog", function () {
  const opus = new CreateModelEntry().run({ id: "opus" });
  const local = new CreateModelEntry().run({ id: "local", provider: "openai-compatible", model: "qwen3-coder" });

  it("finds an entry by id", function () {
    const catalog = new ModelCatalog([opus, local], "opus");

    const entry = catalog.find("local");

    if (entry === undefined) {
      assert.fail("entry should not be undefined");
    }
    assert.strictEqual(entry.model, "qwen3-coder");
  });

  it("finds no entry for an unknown id", function () {
    const catalog = new ModelCatalog([opus, local], "opus");

    const entry = catalog.find("gpt");

    assert.strictEqual(entry, undefined);
  });

  it("returns the default entry", function () {
    const catalog = new ModelCatalog([opus, local], "local");

    assert.strictEqual(catalog.defaultEntry.id, "local");
  });

  it("lists the entries in order", function () {
    const catalog = new ModelCatalog([opus, local], "opus");

    assert.deepStrictEqual(catalog.entries, [opus, local]);
  });

  it("lists each key variable once", function () {
    const sonnet = new CreateModelEntry().run({ id: "sonnet" });
    const keyed = new CreateModelEntry().run({ id: "gpt", provider: "openai-compatible", keyEnv: "OPENAI_API_KEY" });
    const catalog = new ModelCatalog([opus, sonnet, keyed], "opus");

    assert.deepStrictEqual(catalog.keyEnvs(), ["ANTHROPIC_API_KEY", "OPENAI_API_KEY"]);
  });

  it("leaves entries without a key out of the key variables", function () {
    const keyless = new CreateModelEntry().run({ id: "local", provider: "openai-compatible", keyEnv: undefined });
    const catalog = new ModelCatalog([keyless], "local");

    assert.deepStrictEqual(catalog.keyEnvs(), []);
  });

  it("lists the entries' own base URLs", function () {
    const ollama = new CreateModelEntry().run({ id: "ollama", provider: "openai-compatible", baseUrl: "http://localhost:11434/v1" });
    const catalog = new ModelCatalog([opus, ollama], "opus");

    assert.deepStrictEqual(catalog.baseUrls(), ["http://localhost:11434/v1"]);
  });

  it("rejects a default that is not listed", function () {
    assert.throws(function () {
      new ModelCatalog([opus], "local");
    }, /The default model "local" is not in the model list/);
  });
});
