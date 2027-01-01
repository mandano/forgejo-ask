import type { IncomingHttpHeaders, OutgoingHttpHeaders } from "node:http";

/** The headers a proxy passes on: all but those that concern only the connection they arrived on (RFC 9110, 7.6.1). */
export default class ForwardedHeaders {
  private static readonly HOP_BY_HOP: readonly string[] = [
    "connection",
    "keep-alive",
    "proxy-authenticate",
    "proxy-authorization",
    "proxy-connection",
    "te",
    "trailer",
    "upgrade",
  ];

  public select(headers: IncomingHttpHeaders): OutgoingHttpHeaders {
    const named = (headers.connection ?? "").toLowerCase().split(",").map((name) => name.trim());
    const selected: OutgoingHttpHeaders = {};
    for (const [name, value] of Object.entries(headers)) {
      if (!ForwardedHeaders.HOP_BY_HOP.includes(name) && !named.includes(name)) {
        selected[name] = value;
      }
    }

    return selected;
  }
}
