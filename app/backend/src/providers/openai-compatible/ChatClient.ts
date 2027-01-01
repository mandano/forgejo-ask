import type OpenAI from "openai";
import type { ChatCompletionCreateParamsStreaming } from "openai/resources/chat/completions";
import type ChatChunkDto from "./ChatChunkDto";
import type ChatChunkReader from "./ChatChunkReader";
import type ChatClientInterface from "./ChatClientInterface";
import type ChatRequestDto from "./ChatRequestDto";

/** Streams Chat Completions through the `openai` SDK, so the SDK stays in this adapter. */
export default class ChatClient implements ChatClientInterface {
  public constructor(
    private readonly _client: OpenAI,
    private readonly _reader: ChatChunkReader,
  ) {}

  public async *stream(request: ChatRequestDto, signal: AbortSignal): AsyncIterable<ChatChunkDto> {
    const params = this.params(request);
    const chunks = await this._client.chat.completions.create(params, { signal });
    for await (const chunk of chunks) {
      yield this._reader.read(chunk);
    }
  }

  private params(request: ChatRequestDto): ChatCompletionCreateParamsStreaming {
    const params: ChatCompletionCreateParamsStreaming = {
      model: request.model,
      messages: request.messages,
      stream: true,
    };
    if (request.reasoningEffort !== undefined) {
      params.reasoning_effort = request.reasoningEffort;
    }
    if (request.store !== undefined) {
      params.store = request.store;
    }

    return params;
  }
}
