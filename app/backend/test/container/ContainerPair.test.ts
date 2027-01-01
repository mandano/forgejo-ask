import assert from "node:assert";
import { describe, it } from "node:test";
import { setImmediate as nextTurn } from "node:timers/promises";
import ContainerPair from "../../src/container/ContainerPair";
import ContainerStarter from "./ContainerStarter";
import RunningContainer from "./RunningContainer";

describe("ContainerPair", function () {
  it("starts the backend only once the gateway is up", async function () {
    const gateway = new RunningContainer();
    const starter = new ContainerStarter([gateway, new RunningContainer()]);
    const pair = new ContainerPair(starter);
    const running = pair.run(["gateway"], ["backend"]);
    await nextTurn();
    const before = starter.started.length;

    gateway.comeUp();
    await nextTurn();

    const after = starter.started.length;
    pair.stop();
    await running;
    assert.deepStrictEqual([before, after], [1, 2]);
  });

  it("starts no backend when the gateway fails to come up", async function () {
    const gateway = new RunningContainer();
    const starter = new ContainerStarter([gateway]);
    const running = new ContainerPair(starter).run(["gateway"], ["backend"]);

    gateway.exit(125);
    await running;

    assert.deepStrictEqual(starter.started, [["gateway"]]);
  });

  it("returns the gateway's exit code when it fails to come up", async function () {
    const gateway = new RunningContainer();
    const running = new ContainerPair(new ContainerStarter([gateway])).run([], []);

    gateway.exit(125);

    assert.strictEqual(await running, 125);
  });

  it("stops the gateway when the backend ends, and returns the backend's code", async function () {
    const gateway = new RunningContainer();
    const backend = new RunningContainer();
    const running = new ContainerPair(new ContainerStarter([gateway, backend])).run([], []);
    gateway.comeUp();
    await nextTurn();

    backend.exit(3);
    const code = await running;

    assert.deepStrictEqual([code, gateway.stops], [3, 1]);
  });

  it("stops the backend when the gateway ends", async function () {
    const gateway = new RunningContainer();
    const backend = new RunningContainer();
    const running = new ContainerPair(new ContainerStarter([gateway, backend])).run([], []);
    gateway.comeUp();
    await nextTurn();

    gateway.exit(1);
    await running;

    assert.strictEqual(backend.stops, 1);
  });

  it("starts no backend when stopped while the gateway is starting", async function () {
    const starter = new ContainerStarter([new RunningContainer()]);
    const pair = new ContainerPair(starter);
    const running = pair.run(["gateway"], ["backend"]);

    pair.stop();
    await running;

    assert.deepStrictEqual(starter.started, [["gateway"]]);
  });
});
