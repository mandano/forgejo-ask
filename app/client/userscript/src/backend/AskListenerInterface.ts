import type StreamEventDto from "@forgejo-ask/shared/StreamEventDto";
import type TransportRequestDto from "./TransportRequestDto";

export default interface AskListenerInterface {
  /** Receives the question's request as the transport gets it, right before it is sent. Not called when nothing is sent. */
  onRequest(request: TransportRequestDto): void;
  /** Receives every delta, then exactly one `done` or `error` (unless the request was aborted). */
  onEvent(event: StreamEventDto): void;
}
