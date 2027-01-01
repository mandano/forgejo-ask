import assert from "node:assert";
import { describe, it } from "node:test";
import EgressTargets from "../../src/container/EgressTargets";
import PairRunArgs from "../../src/container/PairRunArgs";
import ModelEndpoints from "../../src/models/ModelEndpoints";
import CreateBackendConfig from "../config/CreateBackendConfig";

describe("PairRunArgs", function () {
  const config = new CreateBackendConfig().run();
  const targets = new EgressTargets(new ModelEndpoints({}));
  const names = { gateway: "a-gateway", backend: "a-backend", socketVolume: "a-sockets", dataVolume: "a-data" };
  const runArgs = new PairRunArgs(config, targets, "localhost/a", names);

  it("names the gateway's container", function () {
    assert.ok(runArgs.gateway([]).includes("a-gateway"));
  });

  it("names the backend's container", function () {
    assert.ok(runArgs.backend([], []).includes("a-backend"));
  });

  it("gives both containers the same sockets", function () {
    const both = [runArgs.gateway([]), runArgs.backend([], [])];

    assert.ok(both.every((args) => args.includes("a-sockets:/sockets")));
  });

  it("gives the data volume to the backend only", function () {
    const both = [runArgs.gateway([]), runArgs.backend([], [])];

    assert.deepStrictEqual(both.map((args) => args.includes("a-data:/data")), [false, true]);
  });

  it("lets the gateway reach the model's endpoint", function () {
    assert.ok(runArgs.gateway([]).includes("api.anthropic.com:443"));
  });
});
