import type StreamEventGuard from "@forgejo-ask/shared/StreamEventGuard";
import type SseParseResultDto from "./SseParseResultDto";

/** Splits buffered SSE text into stream events. Messages that aren't valid events are skipped. */
export default class SseParser {
  public constructor(private readonly _guard: StreamEventGuard) {}

  public parse(buffer: string): SseParseResultDto {
    const normalized = buffer.replace(/\r\n?/g, "\n");
    const messages = normalized.split("\n\n");
    const rest = messages.pop() ?? "";
    const events: SseParseResultDto["events"] = [];

    for (const message of messages) {
      const data = this.data(message);
      if (data === undefined) {
        continue;
      }

      const json = this.tryParse(data);
      const event = this._guard.check(json);
      if (event !== undefined) {
        events.push(event);
      }
    }

    return { events, rest };
  }

  private data(message: string): string | undefined {
    const lines: string[] = [];
    for (const line of message.split("\n")) {
      if (line.startsWith("data:")) {
        const value = line.slice(5).replace(/^ /, "");
        lines.push(value);
      }
    }

    return lines.length === 0 ? undefined : lines.join("\n");
  }

  private tryParse(data: string): unknown {
    try {
      return JSON.parse(data);
    } catch {
      return undefined;
    }
  }
}
