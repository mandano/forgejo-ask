import assert from "node:assert";
import { afterEach, describe, it } from "node:test";
import FreePort from "../../src/process/FreePort";
import PortProbe from "../../src/process/PortProbe";
import CreateListeningPort from "./CreateListeningPort";

describe("PortProbe", function () {
  const createListeningPort = new CreateListeningPort();

  afterEach(function () {
    createListeningPort.remove();
  });

  it("is open when a server listens on the port", async function () {
    const port = await createListeningPort.run();

    const open = await new PortProbe().isOpen(port);

    assert.strictEqual(open, true);
  });

  it("is closed when nothing listens on the port", async function () {
    const port = await new FreePort().find();

    const open = await new PortProbe().isOpen(port);

    assert.strictEqual(open, false);
  });
});
