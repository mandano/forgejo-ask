import type Anthropic from "@anthropic-ai/sdk";
import type { BetaMessageStreamParams, BetaRawMessageStreamEvent } from "@anthropic-ai/sdk/resources/beta/messages/messages";
import AnswerRefusedError from "../../../ask/AnswerRefusedError";
import type AnswererInterface from "../../../ask/AnswererInterface";
import type PromptDto from "../../../ask/PromptDto";
import type ModelEntryDto from "../../../models/ModelEntryDto";
import type ClaudeErrorMapper from "./ClaudeErrorMapper";

/**
 * Answers through the Claude Messages API. Stores nothing: the whole thread arrives with each call.
 * Server-side fallbacks let the API retry on another model when a safety classifier declines.
 */
export default class ClaudeApiAnswerer implements AnswererInterface {
  private static readonly MAX_TOKENS = 64_000;

  public constructor(
    private readonly _client: Anthropic,
    private readonly _entry: ModelEntryDto,
    private readonly _errorMapper: ClaudeErrorMapper,
  ) {}

  public async *stream(prompt: PromptDto, signal: AbortSignal): AsyncIterable<string> {
    const params = this.params(prompt);
    const events = this._client.beta.messages.stream(params, { signal });
    yield* this.tryTexts(events);
  }

  private params(prompt: PromptDto): BetaMessageStreamParams {
    const messages: BetaMessageStreamParams["messages"] = [];
    for (const turn of prompt.turns) {
      messages.push({ role: turn.role, content: turn.text });
    }

    const params: BetaMessageStreamParams = {
      model: this._entry.model,
      max_tokens: ClaudeApiAnswerer.MAX_TOKENS,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      thinking: { type: "adaptive" },
      cache_control: { type: "ephemeral" },
      system: prompt.system,
      messages,
    };
    // Without an effort the API's own default applies.
    if (this._entry.effort !== undefined) {
      params.output_config = { effort: this._entry.effort };
    }

    return params;
  }

  private async *tryTexts(events: AsyncIterable<BetaRawMessageStreamEvent>): AsyncIterable<string> {
    try {
      yield* this.texts(events);
    } catch (error) {
      throw this._errorMapper.map(error);
    }
  }

  private async *texts(events: AsyncIterable<BetaRawMessageStreamEvent>): AsyncIterable<string> {
    for await (const event of events) {
      if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
        yield event.delta.text;
      }

      if (event.type === "message_delta" && event.delta.stop_reason === "refusal") {
        throw new AnswerRefusedError();
      }
    }
  }
}
