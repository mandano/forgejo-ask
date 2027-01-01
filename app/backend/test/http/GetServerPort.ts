import type { Server } from "node:http";

/** The port a listening server is bound to. */
export default class GetServerPort {
  public run(server: Server): number {
    const address = server.address();
    if (address === null || typeof address === "string") {
      throw new Error("the server is not bound to a TCP port");
    }

    return address.port;
  }
}
