import { request as httpRequest } from "node:http";
import type { ClientRequest, IncomingMessage, ServerResponse } from "node:http";
import type ForwardedHeaders from "./ForwardedHeaders";

/** Forwards a plain http request (a Forgejo or a model server on this machine) and streams the answer back. */
export default class EgressForwarder {
  public constructor(private readonly _headers: ForwardedHeaders) {}

  /** `onFailure` gets the error code when the target can't be reached; the client then gets a `502`. */
  public forward(url: URL, incoming: IncomingMessage, response: ServerResponse, onFailure: (code: string) => void): void {
    const headers = this._headers.select(incoming.headers);
    // The URL decides where the request goes, so the target must not see another host's name.
    headers.host = url.host;
    const outgoing = httpRequest(url, { method: incoming.method, headers, agent: false });
    outgoing.on("response", (answer) => this.answer(answer, response));
    outgoing.on("error", (error) => this.fail(error, response, onFailure));
    // The client went away, for example because the reviewer stopped the answer.
    response.on("close", () => this.abandon(outgoing, response));
    incoming.pipe(outgoing);
  }

  private answer(answer: IncomingMessage, response: ServerResponse): void {
    const headers = this._headers.select(answer.headers);
    response.writeHead(answer.statusCode ?? 502, headers);
    // A stream's headers must not wait for its first event.
    response.flushHeaders();
    answer.on("error", () => response.destroy());
    answer.pipe(response);
  }

  private abandon(outgoing: ClientRequest, response: ServerResponse): void {
    if (!response.writableFinished) {
      outgoing.destroy();
    }
  }

  private fail(error: Error, response: ServerResponse, onFailure: (code: string) => void): void {
    if (response.headersSent || response.destroyed) {
      response.destroy();
      return;
    }

    const code = "code" in error ? `${error.code}` : error.name;
    onFailure(code);
    response.writeHead(502, { "Content-Length": 0 });
    response.end();
  }
}
