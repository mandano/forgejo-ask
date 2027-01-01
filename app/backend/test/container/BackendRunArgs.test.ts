import assert from "node:assert";
import { describe, it } from "node:test";
import BackendRunArgs from "../../src/container/BackendRunArgs";
import ProxyEnv from "../../src/container/ProxyEnv";
import CreateBackendConfig from "../config/CreateBackendConfig";
import FlagValues from "./FlagValues";

describe("BackendRunArgs", function () {
  const settings = { image: "localhost/ask", name: "ask", socketVolume: "ask-sockets", options: [] };
  const runArgs = new BackendRunArgs(settings, "ask-data", new ProxyEnv());
  const createConfig = new CreateBackendConfig();
  const flagValues = new FlagValues();

  it("builds the run command up to the variables", function () {
    const config = createConfig.run();

    const args = runArgs.build(config, []);

    const firstEnv = args.indexOf("--env");
    assert.deepStrictEqual(args.slice(0, firstEnv), [
      "run",
      "--rm",
      "--name",
      "ask",
      "--userns=keep-id",
      "--read-only",
      "--tmpfs",
      "/tmp",
      "--cap-drop=all",
      "--security-opt=no-new-privileges",
      "--http-proxy=false",
      "--network=none",
      "--volume",
      "ask-data:/data",
      "--volume",
      "ask-sockets:/sockets",
    ]);
  });

  it("puts further options before the image", function () {
    const config = createConfig.run();
    const withOptions = new BackendRunArgs({ ...settings, options: ["--log-driver=none"] }, "ask-data", new ProxyEnv());

    const args = withOptions.build(config, []);

    const option = args.indexOf("--log-driver=none");
    const image = args.indexOf("localhost/ask");
    assert.ok(option > 0 && option < image);
  });

  it("has no network and publishes no port", function () {
    const config = createConfig.run();

    const args = runArgs.build(config, []);

    const networkArgs = args.filter((arg) => arg.startsWith("--network") || arg.startsWith("--publish"));
    assert.deepStrictEqual(networkArgs, ["--network=none"]);
  });

  it("mounts each local root read-only at the same path", function () {
    const config = createConfig.run({ localRoots: ["/home/me/src", "/srv/git"] });

    const args = runArgs.build(config, []);

    const volumes = flagValues.run(args, "--volume");
    assert.deepStrictEqual(volumes, ["ask-data:/data", "ask-sockets:/sockets", "/home/me/src:/home/me/src:ro", "/srv/git:/srv/git:ro"]);
  });

  it("passes the inherited variables by name only, so no value is on the command line", function () {
    const config = createConfig.run();

    const args = runArgs.build(config, ["ANTHROPIC_API_KEY", "FORGEJO_ASK_SECRET"]);

    const envs = flagValues.run(args, "--env");
    assert.deepStrictEqual(envs.slice(0, 2), ["ANTHROPIC_API_KEY", "FORGEJO_ASK_SECRET"]);
  });

  it("sets the configured port after the inherited variables, so it wins", function () {
    const config = createConfig.run({ port: 9000 });

    const args = runArgs.build(config, ["FORGEJO_ASK_PORT"]);

    const envs = flagValues.run(args, "--env");
    assert.deepStrictEqual(envs.slice(0, 2), ["FORGEJO_ASK_PORT", "FORGEJO_ASK_PORT=9000"]);
  });

  it("starts the backend with the bridges preloaded", function () {
    const config = createConfig.run();

    const args = runArgs.build(config, []);

    assert.deepStrictEqual(args.slice(-5), ["localhost/ask", "node", "--import", "./app/backend/dist/bridges.mjs", "app/backend/dist/main.mjs"]);
  });
});
