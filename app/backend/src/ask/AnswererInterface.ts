import type PromptDto from "./PromptDto";

export default interface AnswererInterface {
  /**
   * Yields the answer text as it is generated. Rejects with `AnswerRefusedError` when the
   * model declines, and stops early when `signal` aborts.
   */
  stream(prompt: PromptDto, signal: AbortSignal): AsyncIterable<string>;
}
