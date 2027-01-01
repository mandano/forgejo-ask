import assert from "node:assert";
import { afterEach, describe, it } from "node:test";
import Poll from "../../src/process/Poll";
import PortProbe from "../../src/process/PortProbe";
import ProcessLauncher from "../../src/process/ProcessLauncher";
import FreePort from "../../src/process/FreePort";

describe("ProcessLauncher", function () {
  let launcher = new ProcessLauncher();

  afterEach(async function () {
    await launcher.stopAll();
    launcher = new ProcessLauncher();
  });

  it("starts a process that keeps running", async function () {
    const port = await new FreePort().find();
    const server = `require("node:net").createServer().listen(${port}, "127.0.0.1")`;
    const probe = new PortProbe();

    launcher.start(process.execPath, ["--eval", server], { cwd: process.cwd(), env: {} });

    await new Poll(100, 50).until("the child's port", () => probe.isOpen(port));
  });

  it("stops every process it started", async function () {
    const port = await new FreePort().find();
    const server = `require("node:net").createServer().listen(${port}, "127.0.0.1")`;
    const probe = new PortProbe();
    launcher.start(process.execPath, ["--eval", server], { cwd: process.cwd(), env: {} });
    await new Poll(100, 50).until("the child's port", () => probe.isOpen(port));

    await launcher.stopAll();

    assert.strictEqual(await probe.isOpen(port), false);
  });

  it("stops a process that has already exited without waiting", async function () {
    launcher.start(process.execPath, ["--eval", "process.exit(0)"], { cwd: process.cwd(), env: {} });
    await new Promise(function (resolve) {
      setTimeout(resolve, 500);
    });

    await launcher.stopAll();
  });
});
