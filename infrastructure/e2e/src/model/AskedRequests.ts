import type RecordedRequestDto from "./RecordedRequestDto";

/**
 * Reads the Messages requests the fake recorded. All specs of a run share the fake, so a spec
 * finds its own request by the question it asked, which only the request's last message holds.
 */
export default class AskedRequests {
  /** The last request whose last message contains the question; undefined when none does. */
  public find(requests: RecordedRequestDto[], question: string): RecordedRequestDto | undefined {
    const asking = requests.filter((request) => this.asks(request, question));
    return asking.at(-1);
  }

  /** How many turns (messages) the request sent; 0 for a body without messages. */
  public turnCount(request: RecordedRequestDto): number {
    return this.messages(request).length;
  }

  private asks(request: RecordedRequestDto, question: string): boolean {
    const messages = this.messages(request);
    const last: unknown = messages.at(-1);
    if (typeof last !== "object" || last === null) {
      return false;
    }

    const content: unknown = Reflect.get(last, "content");
    const text = this.text(content);
    return text.includes(question);
  }

  private messages(request: RecordedRequestDto): unknown[] {
    const body = request.body;
    if (typeof body !== "object" || body === null) {
      return [];
    }

    const messages: unknown = Reflect.get(body, "messages");
    return Array.isArray(messages) ? messages : [];
  }

  /** A message's content is a string, or a list of blocks of which the text blocks count. */
  private text(content: unknown): string {
    if (typeof content === "string") {
      return content;
    }

    if (!Array.isArray(content)) {
      return "";
    }

    const parts = content.map((block: unknown) => this.blockText(block));
    return parts.join("");
  }

  private blockText(block: unknown): string {
    if (typeof block !== "object" || block === null) {
      return "";
    }

    const text: unknown = Reflect.get(block, "text");
    return typeof text === "string" ? text : "";
  }
}
