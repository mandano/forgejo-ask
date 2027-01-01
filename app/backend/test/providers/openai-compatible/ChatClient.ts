import type ChatChunkDto from "../../../src/providers/openai-compatible/ChatChunkDto";
import type ChatClientInterface from "../../../src/providers/openai-compatible/ChatClientInterface";
import type ChatRequestDto from "../../../src/providers/openai-compatible/ChatRequestDto";

/** Yields fixed chunks, then optionally throws. Records the requests it was given. */
export default class ChatClient implements ChatClientInterface {
  public readonly requests: ChatRequestDto[] = [];

  public constructor(
    private readonly _chunks: ChatChunkDto[],
    private readonly _failure?: unknown,
  ) {}

  public async *stream(request: ChatRequestDto): AsyncIterable<ChatChunkDto> {
    this.requests.push(request);
    for (const chunk of this._chunks) {
      yield chunk;
    }

    if (this._failure !== undefined) {
      throw this._failure;
    }

    await Promise.resolve();
  }
}
