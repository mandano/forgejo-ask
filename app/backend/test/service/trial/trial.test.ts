import assert from "node:assert";
import { afterEach, beforeEach, describe, it } from "node:test";
import TrialWorld from "./TrialWorld";

describe("trial.sh", function () {
  let world: TrialWorld;

  beforeEach(function () {
    world = new TrialWorld();
  });

  afterEach(function () {
    world.remove();
  });

  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"] as const) {
    it(`removes its containers, volumes and image on ${signal}`, async function () {
      await world.run(signal);

      assert.deepStrictEqual(world.things(), []);
    });
  }

  it("removes the download", async function () {
    await world.run("SIGINT");

    assert.strictEqual(world.hasDownload(), false);
  });

  it("writes nothing into the home folder", async function () {
    await world.run("SIGINT");

    assert.deepStrictEqual(world.homeFiles(), []);
  });

  it("gives the backend the key, and the token with its site, on standard input", async function () {
    await world.run("SIGINT");

    assert.match(world.backendInput(), /^ANTHROPIC_API_KEY=sk-key\nFORGEJO_ASK_FORGEJO_TOKEN=https:\/\/git\.example\.org=t0ken$/m);
  });

  it("leaves the token out when there is none", async function () {
    await world.run("SIGINT", { FORGEJO_ASK_FORGEJO_TOKEN: "" });

    assert.doesNotMatch(world.backendInput(), /FORGEJO_TOKEN/);
  });

  it("puts no key on a command line", async function () {
    const { calls } = await world.run("SIGINT");

    assert.doesNotMatch(calls, /t0ken|sk-key/);
  });

  it("shows the shared secret the backend got", async function () {
    const { output } = await world.run("SIGINT");
    const match = /^FORGEJO_ASK_SECRET=([0-9a-f]{64})$/m.exec(world.backendInput());
    if (match === null) {
      assert.fail("the backend should have got a secret of 32 bytes");
    }

    assert.ok(output.includes(`   ${match[1]}\n`));
  });

  it("uses the port that was named", async function () {
    const { output } = await world.run("SIGINT", { FORGEJO_ASK_PORT: "8788" });

    assert.match(output, /http:\/\/127\.0\.0\.1:8788$/m);
  });

  it("passes podman each argument whole", async function () {
    const { calls } = await world.run("SIGINT");

    assert.match(calls, /^start gateway an argument with {2}spaces$/m);
  });

  it("names a setting that can't be used", async function () {
    world.breakPart("settings");
    const { output } = await world.run();

    assert.match(output, /the settings can't be used: the setting is bad\n/);
  });

  for (const part of ["build", "settings", "gateway", "backend"] as const) {
    it(`leaves nothing behind when the start fails at the ${part}`, async function () {
      world.breakPart(part);
      const { exitCode } = await world.run();

      assert.deepStrictEqual([exitCode, world.things(), world.hasDownload()], [1, [], false]);
    });
  }

  it("leaves a running trial alone", async function () {
    world.create("forgejo-ask-trial-backend");
    const { exitCode } = await world.run();

    assert.deepStrictEqual([exitCode, world.things()], [1, ["forgejo-ask-trial-backend"]]);
  });

  it("removes the data of a trial that ended with the computer before it starts", async function () {
    world.create("forgejo-ask-trial-data");
    world.breakPart("settings");
    const { calls } = await world.run();

    assert.match(calls, /volume rm forgejo-ask-trial-data\n[^]*build/);
  });
});
