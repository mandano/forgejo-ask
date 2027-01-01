import type ChatChunkDto from "./ChatChunkDto";
import type ChatRequestDto from "./ChatRequestDto";

export default interface ChatClientInterface {
  /** Streams one Chat Completions answer. Rejects with the SDK's errors; stops when `signal` aborts. */
  stream(request: ChatRequestDto, signal: AbortSignal): AsyncIterable<ChatChunkDto>;
}
