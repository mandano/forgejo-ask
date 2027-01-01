import assert from "node:assert";
import { describe, it } from "node:test";
import CascadeSecretStore from "../../src/secrets/CascadeSecretStore";
import EmptySecretStore from "../../src/secrets/EmptySecretStore";
import SecretStoreFactory from "../../src/secrets/SecretStoreFactory";
import Logger from "../logging/Logger";
import CommandRunner from "./CommandRunner";
import CreateCommandError from "./CreateCommandError";

describe("SecretStoreFactory", function () {
  it("reads the keyrings by default", function () {
    const factory = new SecretStoreFactory(new CommandRunner({ started: false }), new Logger());

    const store = factory.create({});

    assert.ok(store instanceof CascadeSecretStore);
  });

  it("asks KDE Wallet first, then the Secret Service", async function () {
    const runner = new CommandRunner({ started: true, exitCode: 1, stdout: "" });
    const store = new SecretStoreFactory(runner, new Logger()).create({ FORGEJO_ASK_KEYRING: "on" });

    await store.lookup("ANTHROPIC_API_KEY");

    const commands: string[] = [];
    for (const call of runner.calls) {
      commands.push(call.command);
    }
    assert.deepStrictEqual(commands, ["kwallet-query", "secret-tool"]);
  });

  it("still asks the Secret Service when kwallet-query crashes", async function () {
    const crash = new CreateCommandError().run({ signal: "SIGTERM", code: null });
    const runner = new CommandRunner(crash);
    const store = new SecretStoreFactory(runner, new Logger()).create({});

    await store.lookup("ANTHROPIC_API_KEY");

    const commands: string[] = [];
    for (const call of runner.calls) {
      commands.push(call.command);
    }
    assert.deepStrictEqual(commands, ["kwallet-query", "secret-tool"]);
  });

  it("reads the kdewallet wallet by default", async function () {
    const runner = new CommandRunner({ started: true, exitCode: 0, stdout: "key" });
    const store = new SecretStoreFactory(runner, new Logger()).create({});

    await store.lookup("ANTHROPIC_API_KEY");

    assert.deepStrictEqual(runner.calls[0], { command: "kwallet-query", args: ["-f", "ForgejoAsk", "-r", "ANTHROPIC_API_KEY", "kdewallet"] });
  });

  it("reads the wallet named by FORGEJO_ASK_KWALLET", async function () {
    const runner = new CommandRunner({ started: true, exitCode: 0, stdout: "key" });
    const store = new SecretStoreFactory(runner, new Logger()).create({ FORGEJO_ASK_KWALLET: "work" });

    await store.lookup("ANTHROPIC_API_KEY");

    assert.deepStrictEqual(runner.calls[0], { command: "kwallet-query", args: ["-f", "ForgejoAsk", "-r", "ANTHROPIC_API_KEY", "work"] });
  });

  it("reads no keyring when it is off", function () {
    const factory = new SecretStoreFactory(new CommandRunner({ started: false }), new Logger());

    const store = factory.create({ FORGEJO_ASK_KEYRING: "off" });

    assert.ok(store instanceof EmptySecretStore);
  });

  it("rejects another value", function () {
    const factory = new SecretStoreFactory(new CommandRunner({ started: false }), new Logger());

    assert.throws(function () {
      factory.create({ FORGEJO_ASK_KEYRING: "kwallet" });
    }, /FORGEJO_ASK_KEYRING must be on or off, got "kwallet"/);
  });
});
