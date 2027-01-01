import net from "node:net";
import FreePort from "../../src/process/FreePort";

/** A free port with a TCP server listening on it; `remove()` closes the servers in `afterEach`. */
export default class CreateListeningPort {
  private readonly _servers: net.Server[] = [];

  public async run(): Promise<number> {
    const port = await new FreePort().find();
    const server = net.createServer();
    this._servers.push(server);
    await new Promise<void>(function (resolve, reject) {
      server.once("error", reject);
      server.listen(port, "127.0.0.1", resolve);
    });
    return port;
  }

  public remove(): void {
    for (const server of this._servers.splice(0)) {
      server.close();
    }
  }
}
