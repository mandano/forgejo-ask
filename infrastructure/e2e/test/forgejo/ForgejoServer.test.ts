import assert from "node:assert";
import { describe, it } from "node:test";
import ForgejoCommand from "../../src/forgejo/ForgejoCommand";
import ForgejoServer from "../../src/forgejo/ForgejoServer";
import HttpProbe from "../../src/process/HttpProbe";
import Poll from "../../src/process/Poll";
import CreateFetch from "../CreateFetch";
import CreateForgejoSettings from "../CreateForgejoSettings";
import ProcessLauncher from "../process/ProcessLauncher";

describe("ForgejoServer", function () {
  const command = new ForgejoCommand(new CreateForgejoSettings().run());

  it("starts forgejo web with the run's config", async function () {
    const launcher = new ProcessLauncher();
    const probe = new HttpProbe(new CreateFetch().run([() => new Response("ok")]));

    await new ForgejoServer(launcher, command, probe, new Poll(3, 1)).start("http://127.0.0.1:3100");

    assert.deepStrictEqual(launcher.startAt(0).args, ["web", "--config", "/scratch/forgejo/app.ini", "--work-path", "/scratch/forgejo"]);
  });

  it("waits until the health check answers", async function () {
    const createFetch = new CreateFetch();
    const probe = new HttpProbe(createFetch.run([() => undefined, () => undefined, () => new Response("ok")]));

    await new ForgejoServer(new ProcessLauncher(), command, probe, new Poll(5, 1)).start("http://127.0.0.1:3100");

    assert.deepStrictEqual(
      createFetch.calls.map((call) => call.url),
      ["http://127.0.0.1:3100/api/healthz", "http://127.0.0.1:3100/api/healthz", "http://127.0.0.1:3100/api/healthz"],
    );
  });
});
