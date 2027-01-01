import assert from "node:assert";
import { describe, it } from "node:test";
import OpenAiStorePolicy from "../../../src/providers/openai-compatible/OpenAiStorePolicy";

describe("OpenAiStorePolicy", function () {
  const policy = new OpenAiStorePolicy();

  it("sends store to OpenAI's default endpoint", function () {
    assert.strictEqual(policy.takesStore(undefined), true);
  });

  it("sends store to OpenAI's API named as base URL", function () {
    assert.strictEqual(policy.takesStore("https://api.openai.com/v1"), true);
  });

  it("sends no store to a local server", function () {
    assert.strictEqual(policy.takesStore("http://localhost:11434/v1"), false);
  });

  it("sends no store to another provider's API", function () {
    assert.strictEqual(policy.takesStore("https://api.mistral.ai/v1"), false);
  });
});
