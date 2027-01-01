import assert from "node:assert";
import { afterEach, describe, it } from "node:test";
import BackendEnvironment from "../../src/backend/BackendEnvironment";
import BackendProcess from "../../src/backend/BackendProcess";
import FreePort from "../../src/process/FreePort";
import Poll from "../../src/process/Poll";
import PortProbe from "../../src/process/PortProbe";
import CreateListeningPort from "../process/CreateListeningPort";
import ProcessLauncher from "../process/ProcessLauncher";
import CreateBackendSettings from "./CreateBackendSettings";

describe("BackendProcess", function () {
  const createListeningPort = new CreateListeningPort();

  afterEach(function () {
    createListeningPort.remove();
  });

  it("runs the bundle with Node and the run's environment", async function () {
    const port = await createListeningPort.run();
    const settings = { ...new CreateBackendSettings().run(), port };
    const launcher = new ProcessLauncher();
    const backend = new BackendProcess(launcher, new BackendEnvironment(), new PortProbe(), new Poll(3, 1), "/repo/app/backend/dist/main.mjs");

    await backend.start(settings);

    const start = launcher.startAt(0);
    assert.deepStrictEqual([start.command, start.args, start.options.env.FORGEJO_ASK_PORT], [process.execPath, ["/repo/app/backend/dist/main.mjs"], String(port)]);
  });

  it("returns the URL the backend listens on", async function () {
    const port = await createListeningPort.run();
    const settings = { ...new CreateBackendSettings().run(), port };
    const backend = new BackendProcess(new ProcessLauncher(), new BackendEnvironment(), new PortProbe(), new Poll(3, 1), "/main.mjs");

    const url = await backend.start(settings);

    assert.strictEqual(url, `http://127.0.0.1:${port}`);
  });

  it("fails when the backend never listens", async function () {
    const port = await new FreePort().find();
    const settings = { ...new CreateBackendSettings().run(), port };
    const backend = new BackendProcess(new ProcessLauncher(), new BackendEnvironment(), new PortProbe(), new Poll(2, 1), "/main.mjs");

    await assert.rejects(backend.start(settings), /Gave up waiting for the backend/);
  });
});
