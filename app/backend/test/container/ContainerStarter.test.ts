import assert from "node:assert";
import { describe, it } from "node:test";
import { setTimeout } from "node:timers/promises";
import ContainerStarter from "../../src/container/ContainerStarter";
import Logger from "../logging/Logger";

// Node stands in for podman, since the unit tests run in a container without it.
describe("ContainerStarter", function () {
  it("reports the exit code", async function () {
    const starter = new ContainerStarter(process.env, new Logger(), process.execPath);

    const container = starter.start(["-e", "process.exit(7)"]);

    assert.strictEqual(await container.exited, 7);
  });

  it("is ready with the first output, and stops on request", async function () {
    const starter = new ContainerStarter(process.env, new Logger(), process.execPath);
    const container = starter.start(["-e", "process.on('SIGTERM', () => process.exit(5)); setInterval(() => {}, 1000); console.log('')"]);

    await container.ready;
    container.stop();

    assert.strictEqual(await container.exited, 5);
  });

  it("sends the stop signal once", async function () {
    const starter = new ContainerStarter(process.env, new Logger(), process.execPath);
    const container = starter.start(["-e", "let n = 0; process.on('SIGTERM', () => { n++; setTimeout(() => process.exit(n), 100); }); setInterval(() => {}, 1000); console.log('')"]);
    await container.ready;

    container.stop();
    await setTimeout(20);
    container.stop();

    assert.strictEqual(await container.exited, 1);
  });

  it("logs and fails when the command doesn't exist", async function () {
    const logger = new Logger();
    const starter = new ContainerStarter(process.env, logger, "/no/such/podman");

    const container = starter.start([]);
    const code = await container.exited;

    assert.deepStrictEqual([code, logger.errors.length], [1, 1]);
  });
});
