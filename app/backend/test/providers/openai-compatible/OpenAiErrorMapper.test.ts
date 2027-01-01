import assert from "node:assert";
import { describe, it } from "node:test";
import OpenAI from "openai";
import AnswerFailedError from "../../../src/ask/AnswerFailedError";
import type OpenAiErrorMapper from "../../../src/providers/openai-compatible/OpenAiErrorMapper";
import UnreadableChatContentError from "../../../src/providers/openai-compatible/UnreadableChatContentError";
import Logger from "../../logging/Logger";
import CreateOpenAiErrorMapper from "./CreateOpenAiErrorMapper";

describe("OpenAiErrorMapper", function () {
  const createMapper = new CreateOpenAiErrorMapper();
  const mapper = createMapper.run("OPENAI_API_KEY");

  function messageFor(error: unknown, used: OpenAiErrorMapper = mapper): string {
    const mapped = used.map(error);
    if (!(mapped instanceof AnswerFailedError)) {
      assert.fail("should map to AnswerFailedError");
    }
    return mapped.message;
  }

  function statusError(status: number): unknown {
    return OpenAI.APIError.generate(status, { error: { message: "failure" } }, "failure", new Headers());
  }

  it("keeps an abort error", function () {
    const abort = new OpenAI.APIUserAbortError();

    assert.strictEqual(mapper.map(abort), abort);
  });

  it("maps content it can't read to a message naming the model", function () {
    const message = messageFor(new UnreadableChatContentError());

    assert.match(message, /^The API for "Qwen" sent part of the answer in a form the backend can't read/);
  });

  it("names the key variable when the credentials are rejected", function () {
    const message = messageFor(statusError(401));

    assert.strictEqual(message, 'The API for "Qwen" rejected the backend\'s credentials. Check OPENAI_API_KEY.');
  });

  it("says that a keyless entry sends no key when credentials are asked for", function () {
    const keyless = createMapper.run(undefined);

    const message = messageFor(statusError(401), keyless);

    assert.match(message, /sends none \(keyEnv\)/);
  });

  it("maps refused access to the model", function () {
    const message = messageFor(statusError(403));

    assert.match(message, /refused access/);
  });

  it("maps a request for payment", function () {
    const message = messageFor(statusError(402));

    assert.strictEqual(message, 'The API for "Qwen" asks for payment. Add credit or a plan in the provider\'s console.');
  });

  it("logs the provider's reason", function () {
    const logger = new Logger();

    createMapper.run("OPENAI_API_KEY", logger).map(statusError(402));

    assert.deepStrictEqual(logger.errors, ['"Qwen": the provider said: 402 failure']);
  });

  it("logs nothing for an error the detail withholds", function () {
    const logger = new Logger();

    createMapper.run("OPENAI_API_KEY", logger).map(statusError(400));

    assert.deepStrictEqual(logger.errors, []);
  });

  it("maps an unknown model", function () {
    const message = messageFor(statusError(404));

    assert.match(message, /doesn't know this model/);
  });

  it("maps a rate limit", function () {
    const message = messageFor(statusError(429));

    assert.match(message, /rate limit/);
  });

  it("maps a rejected request", function () {
    const message = messageFor(statusError(400));

    assert.match(message, /rejected the request/);
  });

  it("maps a request the server can't process like a rejected one", function () {
    const message = messageFor(statusError(422));

    assert.match(message, /rejected the request/);
  });

  it("maps a connection error", function () {
    const error = new OpenAI.APIConnectionError({ message: "offline" });

    const message = messageFor(error);

    assert.strictEqual(message, 'The backend could not reach the API for "Qwen".');
  });

  it("maps a server error with its status", function () {
    const message = messageFor(statusError(503));

    assert.match(message, /status 503/);
  });

  it("maps an error event in the stream, which has no status", function () {
    const error = new OpenAI.APIError(undefined, { message: "overloaded" }, undefined, new Headers());

    const message = messageFor(error);

    assert.match(message, /status unknown/);
  });

  it("passes other errors through", function () {
    const error = new TypeError("bug");

    assert.strictEqual(mapper.map(error), error);
  });
});
