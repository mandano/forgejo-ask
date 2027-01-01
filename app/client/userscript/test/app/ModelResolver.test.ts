import assert from "node:assert";
import { describe, it } from "node:test";
import ModelResolver from "../../src/app/ModelResolver";
import CreateCapabilities from "./CreateCapabilities";

describe("ModelResolver", function () {
  const resolver = new ModelResolver();
  const createCapabilities = new CreateCapabilities();
  const capabilities = createCapabilities.withModels();

  it("takes the first candidate the backend lists for the mode", function () {
    assert.strictEqual(resolver.resolve(["local", "opus"], "diff", capabilities), "local");
  });

  it("skips a candidate that can't answer in the mode", function () {
    assert.strictEqual(resolver.resolve(["local", "opus"], "checkout", capabilities), "opus");
  });

  it("skips a candidate the backend doesn't list", function () {
    assert.strictEqual(resolver.resolve(["gpt", "local"], "diff", capabilities), "local");
  });

  it("falls back to the backend's default model", function () {
    assert.strictEqual(resolver.resolve([undefined, undefined], "diff", capabilities), "opus");
  });

  it("checks a missing mode as the backend's default mode", function () {
    assert.strictEqual(resolver.resolve(["local"], undefined, capabilities), "opus");
  });

  it("falls back to the first model for the mode when the default can't answer in it", function () {
    const localDefault = createCapabilities.withModels({ models: [CreateCapabilities.LOCAL, CreateCapabilities.OPUS], defaultModel: "local" });

    assert.strictEqual(resolver.resolve([], "checkout", localDefault), "opus");
  });

  it("names no model when no model can answer in the mode", function () {
    const localOnly = createCapabilities.withModels({ models: [CreateCapabilities.LOCAL], defaultModel: "local" });

    assert.strictEqual(resolver.resolve([], "checkout", localOnly), undefined);
  });

  it("names no model for a backend that can't choose models", function () {
    assert.strictEqual(resolver.resolve(["opus"], "diff", createCapabilities.run()), undefined);
  });

  it("takes the first setting as it is while the backend is unknown", function () {
    assert.strictEqual(resolver.resolve([undefined, "gpt", "opus"], "checkout", undefined), "gpt");
  });

  it("names no model while the backend is unknown and nothing is set", function () {
    assert.strictEqual(resolver.resolve([undefined, undefined], "diff", undefined), undefined);
  });
});
