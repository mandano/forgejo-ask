import type ProtocolEventDto from "@forgejo-ask/shared/ProtocolEventDto";
import type StreamEventDto from "@forgejo-ask/shared/StreamEventDto";

/** Formats one stream event as an SSE message. JSON keeps newlines out of the `data:` line. */
export default class SseEventFormatter {
  public format(event: StreamEventDto | ProtocolEventDto): string {
    const json = JSON.stringify(event);
    return `data: ${json}\n\n`;
  }
}
