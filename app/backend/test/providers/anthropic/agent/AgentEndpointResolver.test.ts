import assert from "node:assert";
import { describe, it } from "node:test";
import AgentEndpointResolver from "../../../../src/providers/anthropic/agent/AgentEndpointResolver";
import CreateModelEntry from "../../../models/CreateModelEntry";

describe("AgentEndpointResolver", function () {
  it("uses the key of the entry's variable", function () {
    const entry = new CreateModelEntry().run({ keyEnv: "GATEWAY_KEY" });

    const endpoint = new AgentEndpointResolver({ GATEWAY_KEY: "g" }).resolve(entry);

    assert.strictEqual(endpoint.apiKey, "g");
  });

  it("uses the entry's base URL", function () {
    const entry = new CreateModelEntry().run({ baseUrl: "http://gateway" });

    const endpoint = new AgentEndpointResolver({ ANTHROPIC_API_KEY: "k" }).resolve(entry);

    assert.strictEqual(endpoint.baseUrl, "http://gateway");
  });

  it("rejects an empty ANTHROPIC_API_KEY", function () {
    const entry = new CreateModelEntry().run();

    assert.throws(function () {
      new AgentEndpointResolver({ ANTHROPIC_API_KEY: "" }).resolve(entry);
    }, /ANTHROPIC_API_KEY must be set, in .env or the keyring/);
  });

  it("rejects an unset ANTHROPIC_API_KEY", function () {
    const entry = new CreateModelEntry().run();

    assert.throws(function () {
      new AgentEndpointResolver({}).resolve(entry);
    }, /ANTHROPIC_API_KEY must be set/);
  });

  it("rejects an entry without a key variable", function () {
    const entry = new CreateModelEntry().run({ keyEnv: undefined });

    assert.throws(function () {
      new AgentEndpointResolver({}).resolve(entry);
    }, /needs a key variable/);
  });

  it("rejects an unset key variable of its own", function () {
    const entry = new CreateModelEntry().run({ keyEnv: "GATEWAY_KEY" });

    assert.throws(function () {
      new AgentEndpointResolver({}).resolve(entry);
    }, /GATEWAY_KEY must be set/);
  });
});
