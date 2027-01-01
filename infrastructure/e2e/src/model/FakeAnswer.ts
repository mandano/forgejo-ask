import StreamEventText from "./StreamEventText";

/**
 * The fake model's answer, the same to every question unless a script gives other parts: a Messages API message as JSON, or the same text as
 * the events of a streamed message, one `content_block_delta` per part.
 */
export default class FakeAnswer {
  public static readonly PARTS = ["The line ", "greets ", "the caller ", "by name."];
  private readonly _eventText = new StreamEventText();

  public constructor(private readonly _parts: readonly string[] = FakeAnswer.PARTS) {}

  public get text(): string {
    return this._parts.join("");
  }

  public message(model: string, text: string): object {
    return {
      id: "msg_fake",
      type: "message",
      role: "assistant",
      model,
      content: text === "" ? [] : [{ type: "text", text }],
      stop_reason: text === "" ? null : "end_turn",
      stop_sequence: null,
      usage: { input_tokens: 10, output_tokens: 10 },
    };
  }

  /** The server-sent events of a streamed answer, each a complete `event:`/`data:` block. */
  public events(model: string): string[] {
    const start = this.message(model, "");
    const deltas = this._parts.map((part) => this.delta(part));
    return [
      this._eventText.format("message_start", { message: start }),
      this._eventText.format("content_block_start", { index: 0, content_block: { type: "text", text: "" } }),
      ...deltas,
      this._eventText.format("content_block_stop", { index: 0 }),
      this._eventText.format("message_delta", { delta: { stop_reason: "end_turn", stop_sequence: null }, usage: { output_tokens: 10 } }),
      this._eventText.format("message_stop", {}),
    ];
  }

  private delta(part: string): string {
    return this._eventText.format("content_block_delta", { index: 0, delta: { type: "text_delta", text: part } });
  }
}
