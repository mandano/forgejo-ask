import assert from "node:assert";
import { describe, it } from "node:test";
import GatewayRunArgs from "../../src/container/GatewayRunArgs";

describe("GatewayRunArgs", function () {
  const runArgs = new GatewayRunArgs({ image: "localhost/ask", name: "ask-gateway", socketVolume: "ask-sockets", options: [] });

  it("builds the run command, with the sockets as the only volume and no variables", function () {
    const args = runArgs.build(8787, [], ["api.anthropic.com:443"]);

    assert.deepStrictEqual(args, [
      "run",
      "--rm",
      "--name",
      "ask-gateway",
      "--userns=keep-id",
      "--read-only",
      "--tmpfs",
      "/tmp",
      "--cap-drop=all",
      "--security-opt=no-new-privileges",
      "--http-proxy=false",
      "--network=pasta:--dns-forward,169.254.1.1",
      "--dns=169.254.1.1",
      "--publish",
      "127.0.0.1:8787:8787",
      "--volume",
      "ask-sockets:/sockets",
      "localhost/ask",
      "node",
      "app/backend/dist/gateway.mjs",
      "8787",
      "api.anthropic.com:443",
    ]);
  });

  it("puts further options before the image", function () {
    const withOptions = new GatewayRunArgs({ image: "localhost/ask", name: "ask-gateway", socketVolume: "ask-sockets", options: ["--log-driver=none"] });

    const args = withOptions.build(8787, [], []);

    const option = args.indexOf("--log-driver=none");
    const image = args.indexOf("localhost/ask");
    assert.ok(option > 0 && option < image);
  });

  it("publishes the configured port on the host's loopback only", function () {
    const args = runArgs.build(9000, [], []);

    assert.ok(args.includes("127.0.0.1:9000:9000"));
  });

  it("forwards each loopback port with its own -T, over IPv4", function () {
    const args = runArgs.build(8787, [3000, 4000], []);

    assert.ok(args.includes("--network=pasta:--dns-forward,169.254.1.1,-4,-T,3000,-T,4000"));
  });
});
