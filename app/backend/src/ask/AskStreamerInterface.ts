import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import type EventSinkInterface from "./EventSinkInterface";

export default interface AskStreamerInterface {
  /** Answers one question: sends its events, then exactly one `done` or `error` unless `signal` aborts. */
  stream(request: AskRequestDto, sink: EventSinkInterface, signal: AbortSignal): Promise<void>;
}
