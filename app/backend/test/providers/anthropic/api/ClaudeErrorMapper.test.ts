import Anthropic from "@anthropic-ai/sdk";
import assert from "node:assert";
import { describe, it } from "node:test";
import AnswerFailedError from "../../../../src/ask/AnswerFailedError";
import ClaudeErrorMapper from "../../../../src/providers/anthropic/api/ClaudeErrorMapper";

describe("ClaudeErrorMapper", function () {
  const mapper = new ClaudeErrorMapper("WORK_ANTHROPIC_KEY");

  it("keeps an abort error", function () {
    const abort = new Anthropic.APIUserAbortError();

    assert.strictEqual(mapper.map(abort), abort);
  });

  it("names the entry's key variable when the credentials are rejected", function () {
    const error = Anthropic.APIError.generate(401, undefined, "invalid x-api-key", new Headers());

    const mapped = mapper.map(error);

    if (!(mapped instanceof AnswerFailedError)) {
      assert.fail("should map to AnswerFailedError");
    }
    assert.match(mapped.message, /Check WORK_ANTHROPIC_KEY/);
  });

  it("maps a connection error", function () {
    const error = new Anthropic.APIConnectionError({ message: "offline" });

    const mapped = mapper.map(error);

    if (!(mapped instanceof AnswerFailedError)) {
      assert.fail("should map to AnswerFailedError");
    }
    assert.match(mapped.message, /could not reach/);
  });

  it("maps a server error with its status", function () {
    const error = Anthropic.APIError.generate(529, undefined, "overloaded", new Headers());

    const mapped = mapper.map(error);

    if (!(mapped instanceof AnswerFailedError)) {
      assert.fail("should map to AnswerFailedError");
    }
    assert.match(mapped.message, /status 529/);
  });

  it("passes other errors through", function () {
    const error = new TypeError("bug");

    assert.strictEqual(mapper.map(error), error);
  });
});
