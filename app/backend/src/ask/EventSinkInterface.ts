import type StreamEventDto from "@forgejo-ask/shared/StreamEventDto";

export default interface EventSinkInterface {
  send(event: StreamEventDto): void;
}
