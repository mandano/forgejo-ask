import assert from "node:assert";
import net from "node:net";
import { describe, it } from "node:test";
import FreePort from "../../src/process/FreePort";

describe("FreePort", function () {
  it("returns a port a server can listen on", async function () {
    const port = await new FreePort().find();
    const server = net.createServer();

    await new Promise<void>(function (resolve, reject) {
      server.once("error", reject);
      server.listen(port, "127.0.0.1", resolve);
    });
    server.close();

    assert.ok(port > 0);
  });
});
