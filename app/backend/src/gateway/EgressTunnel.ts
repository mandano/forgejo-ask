import { connect } from "node:net";
import type { Duplex } from "node:stream";
import type EgressTargetDto from "./EgressTargetDto";
import type SocketJoiner from "./SocketJoiner";

/**
 * Answers a `CONNECT` request: opens a connection to the target and passes the bytes through. With
 * https they are encrypted end to end, so the gateway sees the host and nothing else.
 */
export default class EgressTunnel {
  public constructor(private readonly _joiner: SocketJoiner) {}

  /** `onFailure` gets the error code when the target can't be reached; the client then gets a `502`. */
  public open(target: EgressTargetDto, client: Duplex, head: Buffer, onFailure: (code: string) => void): void {
    const host = target.host.replace(/^\[|\]$/g, "");
    const server = connect(target.port, host);
    let connected = false;
    const fail = function (error: Error): void {
      if (connected) {
        return;
      }

      const code = "code" in error ? `${error.code}` : error.name;
      onFailure(code);
      client.end("HTTP/1.1 502 Bad Gateway\r\nContent-Length: 0\r\nConnection: close\r\n\r\n");
    };
    const abandon = function (): void {
      server.destroy();
    };
    server.on("error", fail);
    client.on("error", abandon);
    client.on("close", abandon);
    server.once("connect", () => {
      connected = true;
      client.off("close", abandon);
      client.write("HTTP/1.1 200 Connection Established\r\n\r\n");
      server.write(head);
      this._joiner.join(client, server);
    });
  }
}
