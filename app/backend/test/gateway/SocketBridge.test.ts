import assert from "node:assert";
import { once } from "node:events";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { connect, createServer } from "node:net";
import type { Server } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, it } from "node:test";
import SocketBridge from "../../src/gateway/SocketBridge";
import SocketJoiner from "../../src/gateway/SocketJoiner";
import Logger from "../logging/Logger";
import ReadText from "./ReadText";

describe("SocketBridge", function () {
  const readText = new ReadText();
  const large = "x".repeat(5_000_000);
  let dir = "";
  let target: Server;
  let bridge: SocketBridge;
  let logger: Logger;

  beforeEach(async function () {
    dir = await mkdtemp(join(tmpdir(), "bridge-"));
    logger = new Logger();
    target = createServer(function (socket): void {
      socket.once("data", (data) => socket.end(`${data}`.startsWith("large") ? large : `got ${data}`));
    });
    target.listen(join(dir, "target.sock"));
    await once(target, "listening");
    bridge = new SocketBridge({ path: join(dir, "target.sock") }, new SocketJoiner(), logger);
  });

  afterEach(async function () {
    await bridge.close();
    target.close();
    await rm(dir, { recursive: true, force: true });
  });

  async function portOfBridge(): Promise<number> {
    const address = await bridge.listen({ host: "127.0.0.1", port: 0 });
    if (address === null || typeof address === "string") {
      throw new Error("the bridge has no port");
    }

    return address.port;
  }

  it("passes a TCP connection on to a Unix socket and back", async function () {
    const port = await portOfBridge();
    const client = connect(port, "127.0.0.1");

    client.write("hello");

    assert.strictEqual(await readText.run(client), "got hello");
  });

  it("passes everything on when the target closes right after writing", async function () {
    const port = await portOfBridge();
    const client = connect(port, "127.0.0.1");

    client.write("large");

    const text = await readText.run(client);
    assert.strictEqual(text.length, large.length);
  });

  it("replaces a socket file left by an earlier run", async function () {
    const path = join(dir, "bridge.sock");
    await writeFile(path, "");

    await bridge.listen({ path });
    const client = connect(path);
    client.write("hello");

    assert.strictEqual(await readText.run(client), "got hello");
  });

  it("closes the connection and logs when the target isn't there", async function () {
    const orphan = new SocketBridge({ path: join(dir, "missing.sock") }, new SocketJoiner(), logger);
    const path = join(dir, "orphan.sock");
    await orphan.listen({ path });

    const text = await readText.run(connect(path));

    await orphan.close();
    assert.deepStrictEqual([text, logger.errors], ["", ["passing a connection on failed with ENOENT"]]);
  });
});
