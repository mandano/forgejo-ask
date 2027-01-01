import assert from "node:assert";
import { describe, it } from "node:test";
import type ModelProvider from "../../src/models/ModelProvider";
import ProviderAnswererFactory from "../../src/models/ProviderAnswererFactory";
import AnswererFactory from "./AnswererFactory";
import CreateModelEntry from "./CreateModelEntry";

describe("ProviderAnswererFactory", function () {
  const createEntry = new CreateModelEntry();

  it("hands the entry to the factory of its provider", function () {
    const anthropic = new AnswererFactory("anthropic");
    const compatible = new AnswererFactory("openai-compatible");
    const factories = new Map<ModelProvider, AnswererFactory>([
      ["anthropic", anthropic],
      ["openai-compatible", compatible],
    ]);
    const entry = createEntry.run({ id: "local", provider: "openai-compatible" });

    new ProviderAnswererFactory(factories).create(entry);

    assert.deepStrictEqual([anthropic.entries, compatible.entries], [[], [entry]]);
  });

  it("rejects an entry whose provider has no factory", function () {
    const factories = new Map<ModelProvider, AnswererFactory>([["anthropic", new AnswererFactory("anthropic")]]);
    const entry = createEntry.run({ id: "local", provider: "openai-compatible" });
    const factory = new ProviderAnswererFactory(factories);

    assert.throws(function () {
      factory.create(entry);
    }, /Model "local": the backend can't answer with provider openai-compatible/);
  });
});
