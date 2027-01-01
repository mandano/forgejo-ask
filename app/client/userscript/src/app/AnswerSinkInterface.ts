import type StreamEventDto from "@forgejo-ask/shared/StreamEventDto";
import type TransportRequestDto from "../backend/TransportRequestDto";
import type OpenThread from "./OpenThread";

export default interface AnswerSinkInterface {
  onQuestionSent(thread: OpenThread, request: TransportRequestDto): void;
  onAnswerEvent(thread: OpenThread, event: StreamEventDto): void;
}
