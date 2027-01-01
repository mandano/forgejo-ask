import assert from "node:assert";
import { describe, it } from "node:test";
import ModelRouter from "../../src/models/ModelRouter";
import AskStreamer from "../ask/AskStreamer";
import CreateAskRequest from "../ask/CreateAskRequest";
import EventSink from "../ask/EventSink";

describe("ModelRouter", function () {
  const createRequest = new CreateAskRequest();

  function router(): ModelRouter {
    const streamers = new Map<string, AskStreamer>([
      ["opus", new AskStreamer("opus")],
      ["local", new AskStreamer("local")],
    ]);
    return new ModelRouter("opus", streamers);
  }

  it("uses the streamer of the requested model", async function () {
    const request = createRequest.run({ model: "local" });
    const sink = new EventSink();

    await router().stream(request, sink, new AbortController().signal);

    assert.deepStrictEqual(sink.events[0], { type: "delta", text: "local" });
  });

  it("uses the default model for a request without one", async function () {
    const request = createRequest.run();
    const sink = new EventSink();

    await router().stream(request, sink, new AbortController().signal);

    assert.deepStrictEqual(sink.events[0], { type: "delta", text: "opus" });
  });

  it("sends an error for a model the backend doesn't list", async function () {
    const request = createRequest.run({ model: "gpt" });
    const sink = new EventSink();

    await router().stream(request, sink, new AbortController().signal);

    assert.deepStrictEqual(sink.events, [{ type: "error", message: "The backend has no model gpt." }]);
  });
});
