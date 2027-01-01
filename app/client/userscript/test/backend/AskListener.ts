import type StreamEventDto from "@forgejo-ask/shared/StreamEventDto";
import type AskListenerInterface from "../../src/backend/AskListenerInterface";
import type TransportRequestDto from "../../src/backend/TransportRequestDto";

export default class AskListener implements AskListenerInterface {
  public readonly events: StreamEventDto[] = [];
  public readonly requests: TransportRequestDto[] = [];

  public onRequest(request: TransportRequestDto): void {
    this.requests.push(request);
  }

  public onEvent(event: StreamEventDto): void {
    this.events.push(event);
  }
}
