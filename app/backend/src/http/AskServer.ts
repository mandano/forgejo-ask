import { createServer } from "node:http";
import type { IncomingMessage, Server, ServerResponse } from "node:http";
import type LoggerInterface from "../logging/LoggerInterface";
import type AskRouter from "./AskRouter";

/**
 * The HTTP server. It binds to the configured address: `127.0.0.1` on the host, so nothing outside
 * this machine can reach it, or `0.0.0.0` inside a container that publishes the port on the host's
 * loopback only.
 */
export default class AskServer {
  private readonly _server: Server;

  public constructor(
    private readonly _router: AskRouter,
    private readonly _logger: LoggerInterface,
  ) {
    this._server = createServer((request, response) => this.onRequest(request, response));
  }

  /** Starts listening; resolves with the bound port (useful with port 0 in tests). */
  public async listen(port: number, host: string): Promise<number> {
    await new Promise<void>((resolve) => this._server.listen(port, host, resolve));
    const address = this._server.address();
    if (address === null || typeof address === "string") {
      throw new Error("server is not bound to a TCP port");
    }

    this._logger.info(`listening on http://${address.address}:${address.port}`, AskServer.name);
    return address.port;
  }

  public async close(): Promise<void> {
    this._server.closeAllConnections();
    await new Promise<void>((resolve) => this._server.close(() => resolve()));
  }

  private onRequest(request: IncomingMessage, response: ServerResponse): void {
    void this.tryHandle(request, response);
  }

  private async tryHandle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    try {
      return await this._router.handle(request, response);
    } catch (error) {
      const name = error instanceof Error ? error.name : typeof error;
      this._logger.error(`request failed with ${name}`, AskServer.name);
      this.fail(response);
    }
  }

  private fail(response: ServerResponse): void {
    if (!response.headersSent) {
      response.writeHead(500, { "Content-Type": "application/json" });
    }
    response.end();
  }
}
