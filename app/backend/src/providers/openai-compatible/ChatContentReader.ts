import UnreadableChatContentError from "./UnreadableChatContentError";

/**
 * Reads the `content` of a streamed delta. Most servers send a string. Reasoning models such as
 * Mistral's send a list of parts instead: `{"type":"thinking"}` parts hold the reasoning, which is
 * not part of the answer, and `{"type":"text"}` parts hold answer text, sometimes in the same chunk
 * as the last thinking part. Any other shape throws, so no answer text is dropped unnoticed.
 */
export default class ChatContentReader {
  private static readonly SKIPPED_PART_TYPES: readonly string[] = ["thinking"];

  /** The answer text of the content; `undefined` when it has none. */
  public read(content: unknown): string | undefined {
    if (content === undefined || content === null) {
      return undefined;
    }

    if (typeof content === "string") {
      return content === "" ? undefined : content;
    }

    if (!Array.isArray(content)) {
      throw new UnreadableChatContentError();
    }

    let text = "";
    for (const part of content) {
      text += this.partText(part);
    }

    return text === "" ? undefined : text;
  }

  private partText(part: unknown): string {
    if (typeof part !== "object" || part === null) {
      throw new UnreadableChatContentError();
    }

    const type: unknown = Reflect.get(part, "type");
    if (typeof type === "string" && ChatContentReader.SKIPPED_PART_TYPES.includes(type)) {
      return "";
    }

    const text: unknown = Reflect.get(part, "text");
    if (type !== "text" || typeof text !== "string") {
      throw new UnreadableChatContentError();
    }

    return text;
  }
}
