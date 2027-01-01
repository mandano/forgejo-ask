import { createServer } from "node:http";
import type { IncomingMessage, Server, ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";

/** A local stand-in for a Chat Completions endpoint: answers every request with a fixed status and SSE chunks. */
export default class ChatCompletionsServer {
  public readonly bodies: unknown[] = [];
  public readonly headers: IncomingMessage["headers"][] = [];
  public readonly paths: string[] = [];
  private readonly _server: Server;

  public constructor(
    private readonly _status: number,
    private readonly _chunks: object[],
    /** The body of a non-200 answer: OpenAI's shape unless a test names another provider's. */
    private readonly _errorBody: object = { error: { message: "failure", type: "error" } },
  ) {
    this._server = createServer((request, response) => this.handle(request, response));
  }

  /** Returns the base URL, as a model entry's `baseUrl` names it. */
  public async start(): Promise<string> {
    await new Promise<void>((resolve) => this._server.listen(0, "127.0.0.1", resolve));
    const address = this._server.address();
    if (address === null || typeof address === "string") {
      throw new Error("server has no port");
    }
    const info: AddressInfo = address;
    return `http://127.0.0.1:${info.port}/v1`;
  }

  public async stop(): Promise<void> {
    this._server.closeAllConnections();
    await new Promise<void>((resolve) => this._server.close(() => resolve()));
  }

  private async handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const chunks: Buffer[] = [];
    for await (const chunk of request) {
      chunks.push(Buffer.from(chunk));
    }
    const text = Buffer.concat(chunks).toString("utf8");
    this.bodies.push(JSON.parse(text));
    this.headers.push(request.headers);
    this.paths.push(request.url ?? "");

    if (this._status !== 200) {
      response.writeHead(this._status, { "content-type": "application/json" });
      response.end(JSON.stringify(this._errorBody));
      return;
    }

    response.writeHead(200, { "content-type": "text/event-stream" });
    for (const chunk of this._chunks) {
      const json = JSON.stringify(chunk);
      response.write(`data: ${json}\n\n`);
    }
    response.end("data: [DONE]\n\n");
  }
}
