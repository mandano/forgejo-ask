import { createServer } from "node:http";
import type { IncomingMessage, Server, ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";

/** A local stand-in for the Messages API: answers every request with a fixed status and SSE events. */
export default class ClaudeApiServer {
  public readonly bodies: unknown[] = [];
  public readonly headers: IncomingMessage["headers"][] = [];
  private readonly _server: Server;

  public constructor(
    private readonly _status: number,
    private readonly _events: object[],
  ) {
    this._server = createServer((request, response) => this.handle(request, response));
  }

  public async start(): Promise<string> {
    await new Promise<void>((resolve) => this._server.listen(0, "127.0.0.1", resolve));
    const address = this._server.address();
    if (address === null || typeof address === "string") {
      throw new Error("server has no port");
    }
    const info: AddressInfo = address;
    return `http://127.0.0.1:${info.port}`;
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

    if (this._status !== 200) {
      response.writeHead(this._status, { "content-type": "application/json" });
      const error = { type: "error", error: { type: "error", message: "failure" } };
      response.end(JSON.stringify(error));
      return;
    }

    response.writeHead(200, { "content-type": "text/event-stream" });
    for (const event of this._events) {
      const json = JSON.stringify(event);
      response.write(`event: ${Reflect.get(event, "type")}\ndata: ${json}\n\n`);
    }
    response.end();
  }
}
