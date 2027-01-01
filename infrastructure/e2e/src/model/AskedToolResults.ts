import type RecordedRequestDto from "./RecordedRequestDto";

/**
 * Reads what the agent's tools gave back for one question, from the request that carries their
 * results to the fake model. Each result is JSON text, so a spec can look for a line of a file.
 */
export default class AskedToolResults {
  /** The results of the question's tool calls, in the order of the blocks; empty when no request carries any. */
  public find(requests: RecordedRequestDto[], question: string): string[] {
    const asking = requests.filter((request) => this.holds(request, question));
    const results = asking.map((request) => this.results(request));
    return results.findLast((texts) => texts.length > 0) ?? [];
  }

  private holds(request: RecordedRequestDto, question: string): boolean {
    const messages = this.list(request.body, "messages");
    return JSON.stringify(messages).includes(question);
  }

  private results(request: RecordedRequestDto): string[] {
    const messages = this.list(request.body, "messages");
    const blocks = messages.flatMap((message) => this.list(message, "content"));
    const results = blocks.filter((block) => this.field(block, "type") === "tool_result");
    return results.map((result) => JSON.stringify(result));
  }

  private list(value: unknown, key: string): unknown[] {
    const field = this.field(value, key);
    return Array.isArray(field) ? field : [];
  }

  private field(value: unknown, key: string): unknown {
    return typeof value === "object" && value !== null ? Reflect.get(value, key) : undefined;
  }
}
