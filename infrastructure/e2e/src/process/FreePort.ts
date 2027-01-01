import net from "node:net";

/** Asks the system for a free TCP port on 127.0.0.1. */
export default class FreePort {
  public async find(): Promise<number> {
    const server = net.createServer();
    await new Promise<void>(function (resolve, reject) {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", resolve);
    });
    const address = server.address();
    await new Promise<void>(function (resolve) {
      server.close(function () {
        resolve();
      });
    });
    if (address === null || typeof address === "string") {
      throw new Error("The free port's server had no TCP address");
    }

    return address.port;
  }
}
