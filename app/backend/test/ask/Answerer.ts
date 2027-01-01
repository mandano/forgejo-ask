import type AnswererInterface from "../../src/ask/AnswererInterface";
import type PromptDto from "../../src/ask/PromptDto";

/** Yields fixed deltas, then optionally throws. Records the prompts it was given. */
export default class Answerer implements AnswererInterface {
  public readonly prompts: PromptDto[] = [];

  public constructor(
    private readonly _deltas: string[],
    private readonly _failure?: unknown,
  ) {}

  public async *stream(prompt: PromptDto, signal: AbortSignal): AsyncIterable<string> {
    this.prompts.push(prompt);
    for (const delta of this._deltas) {
      if (signal.aborted) {
        return;
      }
      yield delta;
    }

    if (this._failure !== undefined) {
      throw this._failure;
    }
  }
}
