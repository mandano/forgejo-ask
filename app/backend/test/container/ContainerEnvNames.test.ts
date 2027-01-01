import assert from "node:assert";
import { describe, it } from "node:test";
import ContainerEnvNames from "../../src/container/ContainerEnvNames";

describe("ContainerEnvNames", function () {
  const names = new ContainerEnvNames([]);

  it("passes the backend settings and the Claude API variables, sorted", function () {
    const found = names.find({ FORGEJO_ASK_SECRET: "s", ANTHROPIC_API_KEY: "k", FORGEJO_ASK_PORT: "8787" });

    assert.deepStrictEqual(found, ["ANTHROPIC_API_KEY", "FORGEJO_ASK_PORT", "FORGEJO_ASK_SECRET"]);
  });

  it("passes the key variables the models name", function () {
    const withModels = new ContainerEnvNames(["OPENAI_API_KEY", "MISTRAL_KEY"]);

    const found = withModels.find({ OPENAI_API_KEY: "o", MISTRAL_KEY: "m" });

    assert.deepStrictEqual(found, ["MISTRAL_KEY", "OPENAI_API_KEY"]);
  });

  it("passes no other variable of a provider the models don't name", function () {
    const withModels = new ContainerEnvNames(["OPENAI_API_KEY"]);

    const found = withModels.find({ OPENAI_ORG_ID: "org", OPENAI_BASE_URL: "http://elsewhere" });

    assert.deepStrictEqual(found, []);
  });

  it("passes no other variable of the launcher", function () {
    const found = names.find({ HOME: "/home/me", PATH: "/usr/bin", SSH_AUTH_SOCK: "/run/agent", CLAUDE_CONFIG_DIR: "/home/me/.claude" });

    assert.deepStrictEqual(found, []);
  });

  it("leaves out the listen address, which the image sets", function () {
    const found = names.find({ FORGEJO_ASK_HOST: "127.0.0.1" });

    assert.deepStrictEqual(found, []);
  });

  it("leaves out the data folder, which the image sets", function () {
    const found = names.find({ FORGEJO_ASK_DATA_DIR: "/home/me/.cache/forgejo-ask" });

    assert.deepStrictEqual(found, []);
  });

  it("leaves out the keyring switch, which the image turns off", function () {
    const found = names.find({ FORGEJO_ASK_KEYRING: "on" });

    assert.deepStrictEqual(found, []);
  });

  it("leaves out the version, which the image was built with", function () {
    const found = names.find({ FORGEJO_ASK_VERSION: "0.0.1" });

    assert.deepStrictEqual(found, []);
  });

  it("skips a variable without a value", function () {
    const found = names.find({ FORGEJO_ASK_FORGEJO_TOKEN: undefined });

    assert.deepStrictEqual(found, []);
  });
});
