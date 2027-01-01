import type { ServerResponse } from "node:http";

/** Sends a small JSON reply, for errors and anything that isn't a stream. */
export default class JsonResponder {
  public send(response: ServerResponse, status: number, body: object, headers: Record<string, string>): void {
    const json = JSON.stringify(body);
    response.writeHead(status, { ...headers, "Content-Type": "application/json" });
    response.end(json);
  }
}
