import { rm } from "node:fs/promises";
import { createServer } from "node:http";
import type { IncomingMessage, Server, ServerResponse } from "node:http";
import type { Duplex } from "node:stream";
import type LoggerInterface from "../logging/LoggerInterface";
import type EgressAllowList from "./EgressAllowList";
import type EgressForwarder from "./EgressForwarder";
import type EgressTargetDto from "./EgressTargetDto";
import type EgressTargetParser from "./EgressTargetParser";
import type EgressTunnel from "./EgressTunnel";

/**
 * The backend container's only way out: an http proxy that connects to the allowed hosts and answers
 * everything else with `403`. Each request is checked, also on a connection that is already open.
 * The log names hosts and ports only, never a path, a header or a body.
 */
export default class EgressProxy {
  private readonly _server: Server;

  public constructor(
    private readonly _allowList: EgressAllowList,
    private readonly _parser: EgressTargetParser,
    private readonly _tunnel: EgressTunnel,
    private readonly _forwarder: EgressForwarder,
    private readonly _logger: LoggerInterface,
  ) {
    this._server = createServer((request, response) => this.onRequest(request, response));
    this._server.on("connect", (request: IncomingMessage, client: Duplex, head: Buffer) => this.onConnect(request, client, head));
  }

  /** Listens on a Unix socket, replacing one left by an earlier run. */
  public async listen(path: string): Promise<void> {
    await rm(path, { force: true });
    await new Promise<void>((resolve, reject) => {
      this._server.once("error", reject);
      this._server.listen(path, resolve);
    });
  }

  public async close(): Promise<void> {
    this._server.closeAllConnections();
    await new Promise<void>((resolve) => this._server.close(() => resolve()));
  }

  private onConnect(request: IncomingMessage, client: Duplex, head: Buffer): void {
    // A client that resets its connection must not stop the gateway.
    client.on("error", () => client.destroy());
    const target = this._parser.fromAuthority(request.url);
    if (target === undefined || !this._allowList.allows(target)) {
      this.logDenied(target);
      client.end("HTTP/1.1 403 Forbidden\r\nContent-Length: 0\r\nConnection: close\r\n\r\n");
      return;
    }

    this._tunnel.open(target, client, head, (code) => this.logFailed(target, code));
  }

  private onRequest(request: IncomingMessage, response: ServerResponse): void {
    const url = URL.parse(request.url ?? "");
    const target = this._parser.fromUrl(request.url);
    // An https URL belongs in a `CONNECT`: forwarding it here would send it in the clear.
    if (url === null || url.protocol !== "http:" || target === undefined || !this._allowList.allows(target)) {
      this.logDenied(target);
      response.writeHead(403, { "Content-Length": 0 });
      response.end();
      return;
    }

    this._forwarder.forward(url, request, response, (code) => this.logFailed(target, code));
  }

  private logDenied(target: EgressTargetDto | undefined): void {
    const name = target === undefined ? "a request without a valid target" : `${target.host}:${target.port}`;
    this._logger.error(`denied ${name}`, EgressProxy.name);
  }

  private logFailed(target: EgressTargetDto, code: string): void {
    this._logger.error(`connecting to ${target.host}:${target.port} failed with ${code}`, EgressProxy.name);
  }
}
