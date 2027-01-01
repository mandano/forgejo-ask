import type ChatChunkDto from "./ChatChunkDto";
import type ChatContentReader from "./ChatContentReader";

/**
 * Reads the first choice of a streamed chunk. Compatible servers differ, so the chunk is read as
 * untrusted: a chunk shape it doesn't know gives a chunk with neither text nor finish reason, and the
 * answerer then fails on the missing end instead of showing an empty answer. Content in a shape it
 * doesn't know throws (see `ChatContentReader`), since skipping it would drop answer text.
 */
export default class ChatChunkReader {
  public constructor(private readonly _content: ChatContentReader) {}

  public read(chunk: unknown): ChatChunkDto {
    const choice = this.firstChoice(chunk);
    if (choice === undefined) {
      return { text: undefined, finishReason: undefined };
    }

    return { text: this.text(choice), finishReason: this.finishReason(choice) };
  }

  private firstChoice(chunk: unknown): object | undefined {
    if (typeof chunk !== "object" || chunk === null) {
      return undefined;
    }

    const choices: unknown = Reflect.get(chunk, "choices");
    if (!Array.isArray(choices)) {
      return undefined;
    }

    const choice: unknown = choices[0];
    if (typeof choice !== "object" || choice === null) {
      return undefined;
    }

    return choice;
  }

  private text(choice: object): string | undefined {
    const delta: unknown = Reflect.get(choice, "delta");
    if (typeof delta !== "object" || delta === null) {
      return undefined;
    }

    const content: unknown = Reflect.get(delta, "content");
    return this._content.read(content);
  }

  private finishReason(choice: object): string | undefined {
    const reason: unknown = Reflect.get(choice, "finish_reason");
    if (typeof reason !== "string" || reason === "") {
      return undefined;
    }

    return reason;
  }
}
