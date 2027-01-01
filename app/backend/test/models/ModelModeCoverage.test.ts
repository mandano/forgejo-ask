import assert from "node:assert";
import { describe, it } from "node:test";
import ModelCatalog from "../../src/models/ModelCatalog";
import ModelModeCoverage from "../../src/models/ModelModeCoverage";
import ModelModes from "../../src/models/ModelModes";
import CreateModelEntry from "./CreateModelEntry";

describe("ModelModeCoverage", function () {
  const coverage = new ModelModeCoverage(new ModelModes());
  const opus = new CreateModelEntry().run({ id: "opus" });
  const local = new CreateModelEntry().run({ id: "local", provider: "openai-compatible" });

  it("accepts a local default for diff next to a Claude model for checkout", function () {
    const catalog = new ModelCatalog([opus, local], "local");

    assert.doesNotThrow(function () {
      coverage.check(catalog, ["diff", "checkout"], "diff");
    });
  });

  it("rejects an agent mode no model can answer in", function () {
    const catalog = new ModelCatalog([local], "local");

    assert.throws(function () {
      coverage.check(catalog, ["diff", "checkout"], "diff");
    }, /FORGEJO_ASK_MODES lists checkout, but no model in FORGEJO_ASK_MODELS can answer in it/);
  });

  it("rejects a default model that can't answer in the default mode", function () {
    const catalog = new ModelCatalog([opus, local], "local");

    assert.throws(function () {
      coverage.check(catalog, ["diff", "checkout"], "checkout");
    }, /The default model "local" can't answer in the default mode checkout/);
  });
});
