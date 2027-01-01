import assert from "node:assert";
import { describe, it } from "node:test";
import ChatErrorBodyNormalizer from "../../../src/providers/openai-compatible/ChatErrorBodyNormalizer";

describe("ChatErrorBodyNormalizer", function () {
  const normalizer = new ChatErrorBodyNormalizer();

  it("moves a top-level message into OpenAI's shape", function () {
    const body = normalizer.normalize('{"object":"error","message":"No credits left","type":"payment_required"}');

    assert.strictEqual(body, '{"error":{"message":"No credits left"}}');
  });

  it("moves a top-level detail into OpenAI's shape", function () {
    const body = normalizer.normalize('{"detail":"Model not found"}');

    assert.strictEqual(body, '{"error":{"message":"Model not found"}}');
  });

  it("keeps a body in OpenAI's shape", function () {
    const body = normalizer.normalize('{"error":{"message":"failure"}}');

    assert.strictEqual(body, undefined);
  });

  it("keeps a body that isn't JSON", function () {
    const body = normalizer.normalize("Bad Gateway");

    assert.strictEqual(body, undefined);
  });

  it("keeps a body without a message", function () {
    const body = normalizer.normalize('{"status":"error"}');

    assert.strictEqual(body, undefined);
  });

  it("keeps a body whose message isn't text", function () {
    const body = normalizer.normalize('{"message":{"text":"nested"}}');

    assert.strictEqual(body, undefined);
  });

  it("keeps a JSON list", function () {
    const body = normalizer.normalize('["message"]');

    assert.strictEqual(body, undefined);
  });
});
