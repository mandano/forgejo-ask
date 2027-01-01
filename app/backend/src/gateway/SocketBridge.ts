import { rm } from "node:fs/promises";
import { connect, createServer } from "node:net";
import type { AddressInfo, Server, Socket } from "node:net";
import type LoggerInterface from "../logging/LoggerInterface";
import type SocketAddressDto from "./SocketAddressDto";
import type SocketJoiner from "./SocketJoiner";

/**
 * Listens on one address and passes every connection on to another. The backend's container has no
 * network, so this is how it is reached (TCP → Unix socket → TCP) and how it reaches the gateway's proxy.
 */
export default class SocketBridge {
  private readonly _server: Server;

  public constructor(
    private readonly _target: SocketAddressDto,
    private readonly _joiner: SocketJoiner,
    private readonly _logger: LoggerInterface,
  ) {
    this._server = createServer((client) => this.onConnection(client));
  }

  /** Resolves with the bound address. A Unix socket left by an earlier run is replaced. */
  public async listen(address: SocketAddressDto): Promise<string | AddressInfo | null> {
    if ("path" in address) {
      await rm(address.path, { force: true });
    }

    await new Promise<void>((resolve, reject) => {
      this._server.once("error", reject);
      this._server.listen(address, resolve);
    });
    return this._server.address();
  }

  public async close(): Promise<void> {
    await new Promise<void>((resolve) => this._server.close(() => resolve()));
  }

  private onConnection(client: Socket): void {
    const server = connect(this._target);
    server.on("error", (error) => this.logFailure(error));
    this._joiner.join(client, server);
  }

  private logFailure(error: Error): void {
    const code = "code" in error ? `${error.code}` : error.name;
    this._logger.error(`passing a connection on failed with ${code}`, SocketBridge.name);
  }
}
