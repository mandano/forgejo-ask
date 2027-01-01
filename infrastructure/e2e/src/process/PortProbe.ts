import net from "node:net";

/** Tells whether something accepts TCP connections on a port of 127.0.0.1 yet. */
export default class PortProbe {
  public async isOpen(port: number): Promise<boolean> {
    return new Promise<boolean>(function (resolve) {
      const socket = net.createConnection({ port, host: "127.0.0.1" });
      socket.once("connect", function () {
        socket.end();
        resolve(true);
      });
      socket.once("error", function () {
        resolve(false);
      });
    });
  }
}
