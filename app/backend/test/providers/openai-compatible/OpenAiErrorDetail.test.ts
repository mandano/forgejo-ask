import assert from "node:assert";
import { describe, it } from "node:test";
import OpenAI from "openai";
import OpenAiErrorDetail from "../../../src/providers/openai-compatible/OpenAiErrorDetail";

describe("OpenAiErrorDetail", function () {
  const detail = new OpenAiErrorDetail();

  function statusError(status: number, message: string): unknown {
    return OpenAI.APIError.generate(status, { error: { message } }, message, new Headers());
  }

  it("describes an error with the provider's reason", function () {
    const text = detail.describe(statusError(402, "No credits left"));

    assert.strictEqual(text, "402 No credits left");
  });

  it("puts the reason on one line", function () {
    const text = detail.describe(statusError(403, "Model not\n  available"));

    assert.strictEqual(text, "403 Model not available");
  });

  it("shortens a long reason", function () {
    const long = "x".repeat(400);

    const text = detail.describe(statusError(503, long));

    assert.strictEqual(text, `503 ${"x".repeat(296)}…`);
  });

  it("withholds a rejected request's reason, which may quote the request", function () {
    const text = detail.describe(statusError(400, "invalid content: const secret = 1"));

    assert.strictEqual(text, undefined);
  });

  it("withholds an unprocessable request's reason", function () {
    const text = detail.describe(statusError(422, "invalid content"));

    assert.strictEqual(text, undefined);
  });

  it("withholds a rejected key's reason, which may quote part of the key", function () {
    const text = detail.describe(statusError(401, "Incorrect API key provided: sk-ab***yz"));

    assert.strictEqual(text, undefined);
  });

  it("describes an error event in the stream, which has no status", function () {
    const error = new OpenAI.APIError(undefined, { message: "overloaded" }, undefined, new Headers());

    const text = detail.describe(error);

    assert.strictEqual(text, "overloaded");
  });

  it("leaves out a connection error", function () {
    const error = new OpenAI.APIConnectionError({ message: "offline" });

    assert.strictEqual(detail.describe(error), undefined);
  });

  it("leaves out errors that don't come from the API", function () {
    assert.strictEqual(detail.describe(new TypeError("bug")), undefined);
  });
});
