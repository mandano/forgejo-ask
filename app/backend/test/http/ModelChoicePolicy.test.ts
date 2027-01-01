import assert from "node:assert";
import { describe, it } from "node:test";
import InvalidFieldError from "../../src/http/InvalidFieldError";
import ModelChoicePolicy from "../../src/http/ModelChoicePolicy";
import ModelCatalog from "../../src/models/ModelCatalog";
import ModelModes from "../../src/models/ModelModes";
import CreateModelEntry from "../models/CreateModelEntry";

describe("ModelChoicePolicy", function () {
  const opus = new CreateModelEntry().run({ id: "opus" });
  const local = new CreateModelEntry().run({ id: "local", provider: "openai-compatible" });

  function createPolicy(defaultId: string): ModelChoicePolicy {
    const catalog = new ModelCatalog([opus, local], defaultId);
    return new ModelChoicePolicy(catalog, new ModelModes(), "diff");
  }

  it("keeps a listed model that serves the mode", function () {
    assert.strictEqual(createPolicy("opus").resolve("local", "diff"), "local");
  });

  it("gives a missing model the default model", function () {
    assert.strictEqual(createPolicy("local").resolve(undefined, "diff"), "local");
  });

  it("gives a null model the default model", function () {
    assert.strictEqual(createPolicy("local").resolve(null, "diff"), "local");
  });

  it("checks a missing mode as the default mode", function () {
    assert.strictEqual(createPolicy("opus").resolve("local", undefined), "local");
  });

  it("rejects an unknown model", function () {
    assert.throws(function () {
      createPolicy("opus").resolve("gpt-5", "diff");
    }, InvalidFieldError);
  });

  it("rejects a model that can't answer in the mode", function () {
    assert.throws(function () {
      createPolicy("opus").resolve("local", "checkout");
    }, /model local can't answer in mode checkout/);
  });

  it("gives a missing model the first model that can answer when the default can't", function () {
    assert.strictEqual(createPolicy("local").resolve(undefined, "working-copy"), "opus");
  });

  it("rejects a missing model when no listed model can answer in the mode", function () {
    const catalog = new ModelCatalog([local], "local");
    const policy = new ModelChoicePolicy(catalog, new ModelModes(), "diff");

    assert.throws(function () {
      policy.resolve(undefined, "checkout");
    }, /model local can't answer in mode checkout/);
  });
});
