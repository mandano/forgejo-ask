import assert from "node:assert";
import { describe, it } from "node:test";
import CommandSecretReader from "../../src/secrets/CommandSecretReader";
import SecretToolStore from "../../src/secrets/SecretToolStore";
import Logger from "../logging/Logger";
import CommandRunner from "./CommandRunner";

describe("SecretToolStore", function () {
  it("looks the variable up under the forgejo-ask service", async function () {
    const runner = new CommandRunner({ started: true, exitCode: 0, stdout: "key" });
    const reader = new CommandSecretReader(runner, new Logger());

    await new SecretToolStore(reader).lookup("ANTHROPIC_API_KEY");

    assert.deepStrictEqual(runner.calls, [
      { command: "secret-tool", args: ["lookup", "service", "forgejo-ask", "name", "ANTHROPIC_API_KEY"] },
    ]);
  });

  it("returns the stored secret", async function () {
    const reader = new CommandSecretReader(new CommandRunner({ started: true, exitCode: 0, stdout: "sk-ant-123\n" }), new Logger());

    const value = await new SecretToolStore(reader).lookup("ANTHROPIC_API_KEY");

    assert.strictEqual(value, "sk-ant-123");
  });
});
