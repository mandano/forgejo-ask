import type FakeAnswer from "./FakeAnswer";
import type FakeToolCallDto from "./FakeToolCallDto";
import type StreamEventText from "./StreamEventText";

/**
 * What the fake model does first when it is asked with tools, as Claude Code does in the agent
 * modes: it reads and searches the fixture's changed file, and tries to read a file outside the
 * checkout, which the backend must deny. It asks for them once per question and answers after that.
 */
export default class FakeToolCalls {
  public static readonly CALLS: readonly FakeToolCallDto[] = [
    { name: "Read", input: { file_path: "src/Greeter.ts" } },
    { name: "Grep", input: { pattern: "trimmed", path: "src", output_mode: "content" } },
    { name: "Read", input: { file_path: "/etc/passwd" } },
  ];

  public constructor(
    private readonly _answer: FakeAnswer,
    private readonly _eventText: StreamEventText,
    private readonly _calls: readonly FakeToolCallDto[] = FakeToolCalls.CALLS,
  ) {}

  /** Whether there are calls to make, and the request offers every tool the calls use and doesn't carry their results yet. */
  public areDue(body: unknown): boolean {
    if (this._calls.length === 0) {
      return false;
    }

    const tools = this.list(body, "tools");
    const names = tools.map((tool) => this.field(tool, "name"));
    if (!this._calls.every((call) => names.includes(call.name))) {
      return false;
    }

    const messages = this.list(body, "messages");
    const last: unknown = messages.at(-1);
    const blocks = this.list(last, "content");
    return !blocks.some((block) => this.field(block, "type") === "tool_result");
  }

  /** The server-sent events of a streamed message that asks for the calls, one block each. */
  public events(model: string): string[] {
    const start = this._answer.message(model, "");
    const blocks = this._calls.flatMap((call, index) => this.block(call, index));
    return [
      this._eventText.format("message_start", { message: start }),
      ...blocks,
      this._eventText.format("message_delta", { delta: { stop_reason: "tool_use", stop_sequence: null }, usage: { output_tokens: 10 } }),
      this._eventText.format("message_stop", {}),
    ];
  }

  private block(call: FakeToolCallDto, index: number): string[] {
    const id = `toolu_fake_${index}`;
    const input = JSON.stringify(call.input);
    return [
      this._eventText.format("content_block_start", { index, content_block: { type: "tool_use", id, name: call.name, input: {} } }),
      this._eventText.format("content_block_delta", { index, delta: { type: "input_json_delta", partial_json: input } }),
      this._eventText.format("content_block_stop", { index }),
    ];
  }

  private list(value: unknown, key: string): unknown[] {
    const field = this.field(value, key);
    return Array.isArray(field) ? field : [];
  }

  private field(value: unknown, key: string): unknown {
    return typeof value === "object" && value !== null ? Reflect.get(value, key) : undefined;
  }
}
