import assert from "node:assert";
import { describe, it } from "node:test";
import CommandSecretReader from "../../src/secrets/CommandSecretReader";
import KWalletStore from "../../src/secrets/KWalletStore";
import Logger from "../logging/Logger";
import CommandRunner from "./CommandRunner";

describe("KWalletStore", function () {
  it("reads the entry named after the variable in the ForgejoAsk folder of the wallet", async function () {
    const runner = new CommandRunner({ started: true, exitCode: 0, stdout: "key" });
    const reader = new CommandSecretReader(runner, new Logger());

    await new KWalletStore(reader, "kdewallet").lookup("ANTHROPIC_API_KEY");

    assert.deepStrictEqual(runner.calls, [
      { command: "kwallet-query", args: ["-f", "ForgejoAsk", "-r", "ANTHROPIC_API_KEY", "kdewallet"] },
    ]);
  });

  it("returns the stored secret", async function () {
    const reader = new CommandSecretReader(new CommandRunner({ started: true, exitCode: 0, stdout: "sk-ant-123\n" }), new Logger());

    const value = await new KWalletStore(reader, "kdewallet").lookup("ANTHROPIC_API_KEY");

    assert.strictEqual(value, "sk-ant-123");
  });

  it("finds nothing when the folder doesn't exist", async function () {
    const reader = new CommandSecretReader(new CommandRunner({ started: true, exitCode: 4, stdout: "" }), new Logger());

    const value = await new KWalletStore(reader, "kdewallet").lookup("ANTHROPIC_API_KEY");

    assert.strictEqual(value, undefined);
  });
});
