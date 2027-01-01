import assert from "node:assert";
import { describe, it } from "node:test";
import AnswerFailedError from "../../src/ask/AnswerFailedError";
import ErrorEventFactory from "../../src/ask/ErrorEventFactory";
import Logger from "../logging/Logger";

describe("ErrorEventFactory", function () {
  const live = new AbortController().signal;

  it("passes on a message that is safe to show", function () {
    const event = new ErrorEventFactory(new Logger()).create(new AnswerFailedError("Rate limit."), live);

    assert.deepStrictEqual(event, { type: "error", message: "Rate limit." });
  });

  it("hides the details of an unexpected error", function () {
    const event = new ErrorEventFactory(new Logger()).create(new TypeError("/home/x/secret"), live);

    assert.deepStrictEqual(event, { type: "error", message: "The backend failed while answering. See its log." });
  });

  it("logs only the name of an unexpected error", function () {
    const logger = new Logger();

    new ErrorEventFactory(logger).create(new TypeError("/home/x/secret"), live);

    assert.deepStrictEqual(logger.errors, ["unexpected TypeError while answering"]);
  });

  it("reports an aborted request as aborted", function () {
    const controller = new AbortController();
    controller.abort();

    const event = new ErrorEventFactory(new Logger()).create(new Error("x"), controller.signal);

    assert.deepStrictEqual(event, { type: "error", message: "aborted" });
  });
});
