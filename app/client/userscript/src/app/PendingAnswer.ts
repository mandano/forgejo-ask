import type StreamEventDto from "@forgejo-ask/shared/StreamEventDto";
import type AskListenerInterface from "../backend/AskListenerInterface";
import type TransportRequestDto from "../backend/TransportRequestDto";
import type AnswerSinkInterface from "./AnswerSinkInterface";
import type OpenThread from "./OpenThread";

/** Tags the events of one request with the thread that asked, so late events can be told apart. */
export default class PendingAnswer implements AskListenerInterface {
  public constructor(
    private readonly _sink: AnswerSinkInterface,
    private readonly _thread: OpenThread,
  ) {}

  public onRequest(request: TransportRequestDto): void {
    this._sink.onQuestionSent(this._thread, request);
  }

  public onEvent(event: StreamEventDto): void {
    this._sink.onAnswerEvent(this._thread, event);
  }
}
