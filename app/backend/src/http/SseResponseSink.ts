import type StreamEventDto from "@forgejo-ask/shared/StreamEventDto";
import type EventSinkInterface from "../ask/EventSinkInterface";
import type SseEventFormatter from "./SseEventFormatter";

type Writable = {
  write(chunk: string): unknown;
};

/** Writes stream events to an HTTP response as SSE messages. */
export default class SseResponseSink implements EventSinkInterface {
  public constructor(
    private readonly _response: Writable,
    private readonly _formatter: SseEventFormatter,
  ) {}

  public send(event: StreamEventDto): void {
    const message = this._formatter.format(event);
    this._response.write(message);
  }
}
