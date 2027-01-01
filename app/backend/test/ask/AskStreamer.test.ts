import assert from "node:assert";
import { describe, it } from "node:test";
import AnswerFailedError from "../../src/ask/AnswerFailedError";
import AnswerRefusedError from "../../src/ask/AnswerRefusedError";
import AskStreamer from "../../src/ask/AskStreamer";
import ErrorEventFactory from "../../src/ask/ErrorEventFactory";
import CreateContextFormatter from "./CreateContextFormatter";
import PromptBuilder from "../../src/ask/PromptBuilder";
import Logger from "../logging/Logger";
import Answerer from "./Answerer";
import CreateAskRequest from "./CreateAskRequest";
import EventSink from "./EventSink";

describe("AskStreamer", function () {
  const request = new CreateAskRequest().run();

  async function run(answerer: Answerer, logger = new Logger(), signal = new AbortController().signal): Promise<EventSink> {
    const streamer = new AskStreamer(new PromptBuilder(new CreateContextFormatter().run()), answerer, new ErrorEventFactory(logger));
    const sink = new EventSink();
    await streamer.stream(request, sink, signal);
    return sink;
  }

  it("sends the deltas and then done", async function () {
    const sink = await run(new Answerer(["Hel", "lo"]));

    assert.deepStrictEqual(sink.events, [
      { type: "delta", text: "Hel" },
      { type: "delta", text: "lo" },
      { type: "done" },
    ]);
  });

  it("passes the built prompt to the answerer", async function () {
    const answerer = new Answerer([]);

    await run(answerer);

    const prompt = answerer.prompts[0];
    if (prompt === undefined) {
      assert.fail("answerer should have been called");
    }
    assert.match(prompt.system, /reviewer/);
  });

  it("sends a refusal as an error event", async function () {
    const sink = await run(new Answerer(["a"], new AnswerRefusedError()));

    assert.deepStrictEqual(sink.events.at(-1), { type: "error", message: "The model declined to answer this question." });
  });

  it("sends an answer failure message", async function () {
    const sink = await run(new Answerer([], new AnswerFailedError("rate limited")));

    assert.deepStrictEqual(sink.events, [{ type: "error", message: "rate limited" }]);
  });

  it("hides the message of an unexpected error", async function () {
    const sink = await run(new Answerer([], new Error("secret detail")));

    assert.deepStrictEqual(sink.events, [{ type: "error", message: "The backend failed while answering. See its log." }]);
  });

  it("logs only the name of an unexpected error", async function () {
    const logger = new Logger();

    await run(new Answerer([], new TypeError("secret detail")), logger);

    assert.deepStrictEqual(logger.errors, ["unexpected TypeError while answering"]);
  });

  it("sends nothing after the client aborted", async function () {
    const controller = new AbortController();
    controller.abort();

    const sink = await run(new Answerer(["a"], new Error("aborted")), new Logger(), controller.signal);

    assert.deepStrictEqual(sink.events, []);
  });
});
