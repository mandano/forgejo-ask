import assert from "node:assert";
import { describe, it } from "node:test";
import ModelProviders from "../../src/models/ModelProviders";

describe("ModelProviders", function () {
  it("finds the anthropic provider", function () {
    const provider = new ModelProviders().find("anthropic");

    if (provider === undefined) {
      assert.fail("provider should not be undefined");
    }
    assert.strictEqual(provider.defaultKeyEnv, "ANTHROPIC_API_KEY");
  });

  it("finds the openai-compatible provider", function () {
    const provider = new ModelProviders().find("openai-compatible");

    if (provider === undefined) {
      assert.fail("provider should not be undefined");
    }
    assert.strictEqual(provider.defaultKeyEnv, "OPENAI_API_KEY");
  });

  it("finds no provider for an unknown name", function () {
    const provider = new ModelProviders().find("gemini");

    assert.strictEqual(provider, undefined);
  });

  it("finds no provider for a value that is not a string", function () {
    const provider = new ModelProviders().find(42);

    assert.strictEqual(provider, undefined);
  });

  it("names every provider", function () {
    const names = new ModelProviders().names();

    assert.deepStrictEqual(names, ["anthropic", "openai-compatible"]);
  });
});
