import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer, request } from "node:http";
import type { IncomingMessage, RequestListener, Server } from "node:http";
import { connect } from "node:net";
import type { Socket } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import EgressAllowList from "../../src/gateway/EgressAllowList";
import EgressForwarder from "../../src/gateway/EgressForwarder";
import EgressProxy from "../../src/gateway/EgressProxy";
import EgressTargetParser from "../../src/gateway/EgressTargetParser";
import EgressTunnel from "../../src/gateway/EgressTunnel";
import ForwardedHeaders from "../../src/gateway/ForwardedHeaders";
import SocketJoiner from "../../src/gateway/SocketJoiner";
import Logger from "../logging/Logger";

/** An `EgressProxy` on a Unix socket in a temp folder, and an http server on the loopback it may connect to. */
export default class Gateway {
  public readonly logger = new Logger();
  private readonly _sockets: Socket[] = [];
  private _origin: Server | undefined;
  private _proxy: EgressProxy | undefined;
  private _dir = "";
  private _port = 0;

  public get port(): number {
    return this._port;
  }

  public async start(listener: RequestListener, extraTargets: { host: string; port: number }[] = []): Promise<void> {
    this._origin = createServer(listener);
    this._origin.listen(0, "127.0.0.1");
    await once(this._origin, "listening");
    const address = this._origin.address();
    if (address === null || typeof address === "string") {
      throw new Error("the origin has no port");
    }

    this._port = address.port;
    this._dir = await mkdtemp(join(tmpdir(), "gateway-"));
    const allowList = new EgressAllowList([{ host: "127.0.0.1", port: this._port }, ...extraTargets]);
    const tunnel = new EgressTunnel(new SocketJoiner());
    const forwarder = new EgressForwarder(new ForwardedHeaders());
    this._proxy = new EgressProxy(allowList, new EgressTargetParser(), tunnel, forwarder, this.logger);
    await this._proxy.listen(this.socketPath);
  }

  public async stop(): Promise<void> {
    for (const socket of this._sockets) {
      socket.destroy();
    }
    await this._proxy?.close();
    this._origin?.closeAllConnections();
    this._origin?.close();
    await rm(this._dir, { recursive: true, force: true });
  }

  /** Sends a plain http request for an absolute URL, as a client does to its proxy. */
  public async request(url: string, headers: Record<string, string> = {}, body?: string): Promise<IncomingMessage> {
    const method = body === undefined ? "GET" : "POST";
    const outgoing = request({ socketPath: this.socketPath, method, path: url, headers, agent: false });
    outgoing.end(body);
    const [answer]: IncomingMessage[] = await once(outgoing, "response");
    if (answer === undefined) {
      throw new Error("no answer");
    }

    return answer;
  }

  /** Opens a connection to the proxy and sends `text`. */
  public send(text: string): Socket {
    const socket = connect(this.socketPath);
    this._sockets.push(socket);
    socket.setEncoding("utf8");
    socket.write(text);
    return socket;
  }

  private get socketPath(): string {
    return join(this._dir, "egress.sock");
  }
}
