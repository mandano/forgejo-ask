import assert from "node:assert";
import { describe, it } from "node:test";
import type AskMode from "@forgejo-ask/shared/AskMode";
import ModeRouter from "../../src/ask/ModeRouter";
import AskStreamer from "./AskStreamer";
import CreateAskRequest from "./CreateAskRequest";
import EventSink from "./EventSink";

describe("ModeRouter", function () {
  const createRequest = new CreateAskRequest();

  it("uses the streamer of the requested mode", async function () {
    const streamers = new Map<AskMode, AskStreamer>([
      ["diff", new AskStreamer("diff")],
      ["checkout", new AskStreamer("checkout")],
    ]);
    const router = new ModeRouter("checkout", streamers);
    const request = createRequest.run({ mode: "diff" });
    const sink = new EventSink();

    await router.stream(request, sink, new AbortController().signal);

    assert.deepStrictEqual(sink.events[0], { type: "delta", text: "diff" });
  });

  it("uses the default mode for a request without one", async function () {
    const streamers = new Map<AskMode, AskStreamer>([
      ["diff", new AskStreamer("diff")],
      ["checkout", new AskStreamer("checkout")],
    ]);
    const router = new ModeRouter("checkout", streamers);
    const request = createRequest.run();
    const sink = new EventSink();

    await router.stream(request, sink, new AbortController().signal);

    assert.deepStrictEqual(sink.events[0], { type: "delta", text: "checkout" });
  });

  it("sends an error for a mode without a streamer", async function () {
    const streamers = new Map<AskMode, AskStreamer>([["diff", new AskStreamer("diff")]]);
    const router = new ModeRouter("diff", streamers);
    const request = createRequest.run({ mode: "checkout" });
    const sink = new EventSink();

    await router.stream(request, sink, new AbortController().signal);

    assert.deepStrictEqual(sink.events, [{ type: "error", message: "The backend has no checkout mode." }]);
  });
});
