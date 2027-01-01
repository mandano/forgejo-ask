import assert from "node:assert";
import { describe, it } from "node:test";
import KeyringSecrets from "../../src/secrets/KeyringSecrets";
import Logger from "../logging/Logger";
import SecretStore from "./SecretStore";

describe("KeyringSecrets", function () {
  it("fills in the secrets the environment leaves out", async function () {
    const store = new SecretStore({ ANTHROPIC_API_KEY: "sk-ant-123", FORGEJO_ASK_SECRET: "0123456789abcdef" });

    const found = await new KeyringSecrets(store, new Logger(), []).find({});

    assert.deepStrictEqual(found, { ANTHROPIC_API_KEY: "sk-ant-123", FORGEJO_ASK_SECRET: "0123456789abcdef" });
  });

  it("looks up the API key, the shared secret and the Forgejo token", async function () {
    const store = new SecretStore();

    await new KeyringSecrets(store, new Logger(), []).find({});

    assert.deepStrictEqual(store.lookups, ["ANTHROPIC_API_KEY", "FORGEJO_ASK_SECRET", "FORGEJO_ASK_FORGEJO_TOKEN"]);
  });

  it("also looks up the models' key variables", async function () {
    const store = new SecretStore({ OPENAI_API_KEY: "sk-openai" });

    const found = await new KeyringSecrets(store, new Logger(), ["OPENAI_API_KEY"]).find({});

    assert.deepStrictEqual(found, { OPENAI_API_KEY: "sk-openai" });
  });

  it("looks up a key variable of the models only once", async function () {
    const store = new SecretStore();

    await new KeyringSecrets(store, new Logger(), ["ANTHROPIC_API_KEY", "OPENAI_API_KEY"]).find({});

    assert.deepStrictEqual(store.lookups, ["ANTHROPIC_API_KEY", "FORGEJO_ASK_SECRET", "FORGEJO_ASK_FORGEJO_TOKEN", "OPENAI_API_KEY"]);
  });

  it("doesn't look up a secret the environment sets", async function () {
    const store = new SecretStore({ ANTHROPIC_API_KEY: "from-keyring" });

    const found = await new KeyringSecrets(store, new Logger(), []).find({ ANTHROPIC_API_KEY: "from-env" });

    assert.deepStrictEqual([found, store.lookups.includes("ANTHROPIC_API_KEY")], [{}, false]);
  });

  it("looks up a secret the environment leaves empty", async function () {
    const store = new SecretStore({ ANTHROPIC_API_KEY: "sk-ant-123" });

    const found = await new KeyringSecrets(store, new Logger(), []).find({ ANTHROPIC_API_KEY: "" });

    assert.deepStrictEqual(found, { ANTHROPIC_API_KEY: "sk-ant-123" });
  });

  it("looks up no other variable", async function () {
    const store = new SecretStore({ HOME: "/home/me" });

    const found = await new KeyringSecrets(store, new Logger(), []).find({});

    assert.deepStrictEqual(found, {});
  });

  it("logs the names it found, never the values", async function () {
    const logger = new Logger();
    const store = new SecretStore({ ANTHROPIC_API_KEY: "sk-ant-123", FORGEJO_ASK_FORGEJO_TOKEN: "token-456" });

    await new KeyringSecrets(store, logger, []).find({});

    assert.ok(logger.infos.includes("read ANTHROPIC_API_KEY, FORGEJO_ASK_FORGEJO_TOKEN from the keyring"));
  });

  it("names the secrets it found nowhere", async function () {
    const logger = new Logger();
    const store = new SecretStore({ ANTHROPIC_API_KEY: "sk-ant-123" });

    await new KeyringSecrets(store, logger, []).find({});

    assert.deepStrictEqual(logger.infos, [
      "read ANTHROPIC_API_KEY from the keyring",
      "FORGEJO_ASK_SECRET, FORGEJO_ASK_FORGEJO_TOKEN neither in the environment nor in the keyring",
    ]);
  });

  it("doesn't call a secret from the environment missing", async function () {
    const logger = new Logger();
    const env = { ANTHROPIC_API_KEY: "a", FORGEJO_ASK_SECRET: "b", FORGEJO_ASK_FORGEJO_TOKEN: "c" };

    await new KeyringSecrets(new SecretStore(), logger, []).find(env);

    assert.deepStrictEqual(logger.infos, []);
  });
});
