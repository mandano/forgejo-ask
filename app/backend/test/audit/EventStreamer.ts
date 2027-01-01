import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import type StreamEventDto from "@forgejo-ask/shared/StreamEventDto";
import type AskStreamerInterface from "../../src/ask/AskStreamerInterface";
import type EventSinkInterface from "../../src/ask/EventSinkInterface";

/** Answers with fixed events, then optionally throws. */
export default class EventStreamer implements AskStreamerInterface {
  public constructor(
    private readonly _events: StreamEventDto[],
    private readonly _failure?: Error,
  ) {}

  public async stream(_request: AskRequestDto, sink: EventSinkInterface): Promise<void> {
    for (const event of this._events) {
      sink.send(event);
    }

    if (this._failure !== undefined) {
      throw this._failure;
    }

    await Promise.resolve();
  }
}
