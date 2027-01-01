import type { Socket } from "node:net";
import type { Duplex } from "node:stream";

/**
 * Passes bytes between two connections in both directions. When one side ends or breaks, the other
 * gets what was already read and is then closed. So stopping an answer in the browser also ends the
 * request at the model provider.
 */
export default class SocketJoiner {
  /** `client` is a `Duplex` because Node types the socket of a `CONNECT` request as one. */
  public join(client: Duplex, server: Socket): void {
    client.pipe(server);
    server.pipe(client);
    this.closeWith(client, server);
    this.closeWith(server, client);
  }

  private closeWith(source: Duplex, other: Duplex): void {
    const close = (): void => this.close(other);
    source.on("error", close);
    source.on("end", close);
    source.on("close", close);
  }

  /** Destroys the connection once everything written to it has been sent. */
  private close(socket: Duplex): void {
    if (socket.destroyed) {
      return;
    }

    if (socket.writableFinished) {
      socket.destroy();
      return;
    }

    socket.once("finish", () => socket.destroy());
    socket.end();
  }
}
