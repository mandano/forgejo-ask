import type StreamEventDto from "@forgejo-ask/shared/StreamEventDto";
import type EventSinkInterface from "../../src/ask/EventSinkInterface";

export default class EventSink implements EventSinkInterface {
  public readonly events: StreamEventDto[] = [];

  public send(event: StreamEventDto): void {
    this.events.push(event);
  }
}
