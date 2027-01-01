import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import type StreamEventDto from "@forgejo-ask/shared/StreamEventDto";
import type AnswererInterface from "./AnswererInterface";
import type AskStreamerInterface from "./AskStreamerInterface";
import type ErrorEventFactory from "./ErrorEventFactory";
import type EventSinkInterface from "./EventSinkInterface";
import type PromptBuilder from "./PromptBuilder";
import type PromptDto from "./PromptDto";

/** `diff` mode: answers one question from the diff alone; sends every text delta, then `done` or `error`. */
export default class AskStreamer implements AskStreamerInterface {
  public constructor(
    private readonly _promptBuilder: PromptBuilder,
    private readonly _answerer: AnswererInterface,
    private readonly _errors: ErrorEventFactory,
  ) {}

  public async stream(request: AskRequestDto, sink: EventSinkInterface, signal: AbortSignal): Promise<void> {
    const prompt = this._promptBuilder.build(request);
    const last = await this.tryForward(prompt, sink, signal);
    if (signal.aborted) {
      return;
    }

    sink.send(last);
  }

  private async tryForward(prompt: PromptDto, sink: EventSinkInterface, signal: AbortSignal): Promise<StreamEventDto> {
    try {
      return await this.forward(prompt, sink, signal);
    } catch (error) {
      return this._errors.create(error, signal);
    }
  }

  private async forward(prompt: PromptDto, sink: EventSinkInterface, signal: AbortSignal): Promise<StreamEventDto> {
    const deltas = this._answerer.stream(prompt, signal);
    for await (const text of deltas) {
      sink.send({ type: "delta", text });
    }

    return { type: "done" };
  }
}
