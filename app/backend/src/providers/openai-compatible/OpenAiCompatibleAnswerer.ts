import AnswerFailedError from "../../ask/AnswerFailedError";
import AnswerRefusedError from "../../ask/AnswerRefusedError";
import type AnswererInterface from "../../ask/AnswererInterface";
import type PromptDto from "../../ask/PromptDto";
import type ModelEntryDto from "../../models/ModelEntryDto";
import type ChatChunkDto from "./ChatChunkDto";
import type ChatClientInterface from "./ChatClientInterface";
import type ChatMessageDto from "./ChatMessageDto";
import type ChatRequestDto from "./ChatRequestDto";
import type OpenAiErrorMapper from "./OpenAiErrorMapper";

/**
 * Answers through a Chat Completions endpoint (OpenAI, Mistral, Ollama, …). Stores nothing: the
 * whole thread arrives with each call. A stream that stops without a finish reason, or finishes
 * without any text, fails instead of showing an empty or cut-off answer.
 */
export default class OpenAiCompatibleAnswerer implements AnswererInterface {
  public constructor(
    private readonly _client: ChatClientInterface,
    private readonly _entry: ModelEntryDto,
    private readonly _errorMapper: OpenAiErrorMapper,
    /** Whether the endpoint takes `store: false`, so the provider keeps no copy of the conversation. */
    private readonly _disableStore: boolean,
  ) {}

  public async *stream(prompt: PromptDto, signal: AbortSignal): AsyncIterable<string> {
    const request = this.request(prompt);
    const chunks = this._client.stream(request, signal);
    yield* this.tryTexts(chunks);
  }

  private request(prompt: PromptDto): ChatRequestDto {
    const messages: ChatMessageDto[] = [{ role: "system", content: prompt.system }];
    for (const turn of prompt.turns) {
      messages.push({ role: turn.role, content: turn.text });
    }

    return {
      model: this._entry.model,
      messages,
      reasoningEffort: this._entry.effort,
      store: this._disableStore ? false : undefined,
    };
  }

  private async *tryTexts(chunks: AsyncIterable<ChatChunkDto>): AsyncIterable<string> {
    try {
      yield* this.texts(chunks);
    } catch (error) {
      throw this._errorMapper.map(error);
    }
  }

  private async *texts(chunks: AsyncIterable<ChatChunkDto>): AsyncIterable<string> {
    let answered = false;
    let finished = false;
    for await (const chunk of chunks) {
      if (chunk.text !== undefined) {
        answered = true;
        yield chunk.text;
      }

      if (chunk.finishReason === "content_filter") {
        throw new AnswerRefusedError();
      }

      if (chunk.finishReason !== undefined) {
        finished = true;
      }
    }

    if (!finished) {
      throw new AnswerFailedError(`The API for "${this._entry.label}" stopped before the answer was finished.`);
    }

    if (!answered) {
      throw new AnswerFailedError(`The API for "${this._entry.label}" sent an empty answer.`);
    }
  }
}
