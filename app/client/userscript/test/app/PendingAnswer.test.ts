import assert from "node:assert";
import { describe, it } from "node:test";
import type StreamEventDto from "@forgejo-ask/shared/StreamEventDto";
import Clock from "@forgejo-ask/shared/test/Clock";
import type AnswerSinkInterface from "../../src/app/AnswerSinkInterface";
import OpenThread from "../../src/app/OpenThread";
import PendingAnswer from "../../src/app/PendingAnswer";
import ThreadModeRule from "../../src/threads/ThreadModeRule";
import ThreadSession from "../../src/threads/ThreadSession";
import type TransportRequestDto from "../../src/backend/TransportRequestDto";
import AskClient from "../backend/AskClient";
import CreateThread from "../threads/CreateThread";

class AnswerSink implements AnswerSinkInterface {
  public readonly received: { thread: OpenThread; event: StreamEventDto }[] = [];

  public readonly sent: { thread: OpenThread; request: TransportRequestDto }[] = [];

  public onQuestionSent(thread: OpenThread, request: TransportRequestDto): void {
    this.sent.push({ thread, request });
  }

  public onAnswerEvent(thread: OpenThread, event: StreamEventDto): void {
    this.received.push({ thread, event });
  }
}

describe("PendingAnswer", function () {
  it("tags each event with its thread", function () {
    const session = new ThreadSession(new CreateThread().run(), new Clock(new Date()), new ThreadModeRule());
    const thread = new OpenThread({ filePath: "a.ts" }, session);
    const sink = new AnswerSink();

    new PendingAnswer(sink, thread).onEvent({ type: "done" });

    assert.deepStrictEqual(sink.received, [{ thread, event: { type: "done" } }]);
  });

  it("tags the question's request with its thread", function () {
    const session = new ThreadSession(new CreateThread().run(), new Clock(new Date()), new ThreadModeRule());
    const thread = new OpenThread({ filePath: "a.ts" }, session);
    const sink = new AnswerSink();

    new PendingAnswer(sink, thread).onRequest(AskClient.SENT);

    assert.deepStrictEqual(sink.sent, [{ thread, request: AskClient.SENT }]);
  });
});
