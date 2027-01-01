import assert from "node:assert";
import { describe, it } from "node:test";
import CommandSecretReader from "../../src/secrets/CommandSecretReader";
import Logger from "../logging/Logger";
import CommandRunner from "./CommandRunner";
import CreateCommandError from "./CreateCommandError";

describe("CommandSecretReader", function () {
  const createError = new CreateCommandError();

  it("runs the command with its arguments", async function () {
    const runner = new CommandRunner({ started: true, exitCode: 0, stdout: "key" });
    const reader = new CommandSecretReader(runner, new Logger());

    await reader.read("ANTHROPIC_API_KEY", "kwallet-query", ["-r", "ANTHROPIC_API_KEY", "kdewallet"]);

    assert.deepStrictEqual(runner.calls, [{ command: "kwallet-query", args: ["-r", "ANTHROPIC_API_KEY", "kdewallet"] }]);
  });

  it("returns the output as the secret", async function () {
    const reader = new CommandSecretReader(new CommandRunner({ started: true, exitCode: 0, stdout: "sk-ant-123" }), new Logger());

    const value = await reader.read("ANTHROPIC_API_KEY", "secret-tool", []);

    assert.strictEqual(value, "sk-ant-123");
  });

  it("drops one trailing line break", async function () {
    const reader = new CommandSecretReader(new CommandRunner({ started: true, exitCode: 0, stdout: "sk-ant-123\n" }), new Logger());

    const value = await reader.read("ANTHROPIC_API_KEY", "secret-tool", []);

    assert.strictEqual(value, "sk-ant-123");
  });

  it("finds nothing when the command fails", async function () {
    const reader = new CommandSecretReader(new CommandRunner({ started: true, exitCode: 4, stdout: "" }), new Logger());

    const value = await reader.read("ANTHROPIC_API_KEY", "kwallet-query", []);

    assert.strictEqual(value, undefined);
  });

  it("finds nothing for empty output", async function () {
    const reader = new CommandSecretReader(new CommandRunner({ started: true, exitCode: 0, stdout: "" }), new Logger());

    const value = await reader.read("ANTHROPIC_API_KEY", "secret-tool", []);

    assert.strictEqual(value, undefined);
  });

  it("finds nothing when the command isn't installed", async function () {
    const reader = new CommandSecretReader(new CommandRunner({ started: false }), new Logger());

    const value = await reader.read("ANTHROPIC_API_KEY", "secret-tool", []);

    assert.strictEqual(value, undefined);
  });

  it("says once that a command isn't installed", async function () {
    const logger = new Logger();
    const reader = new CommandSecretReader(new CommandRunner({ started: false }), logger);

    await reader.read("ANTHROPIC_API_KEY", "secret-tool", []);
    await reader.read("ANTHROPIC_API_KEY", "secret-tool", []);

    assert.deepStrictEqual(logger.infos, ["secret-tool is not installed, so the backend skips it"]);
  });

  it("doesn't run a missing command again", async function () {
    const runner = new CommandRunner({ started: false });
    const reader = new CommandSecretReader(runner, new Logger());

    await reader.read("ANTHROPIC_API_KEY", "secret-tool", []);
    await reader.read("ANTHROPIC_API_KEY", "secret-tool", []);

    assert.strictEqual(runner.calls.length, 1);
  });

  it("still runs another command after one is missing", async function () {
    const runner = new CommandRunner({ started: false });
    const reader = new CommandSecretReader(runner, new Logger());

    await reader.read("ANTHROPIC_API_KEY", "kwallet-query", []);
    await reader.read("ANTHROPIC_API_KEY", "secret-tool", []);

    assert.strictEqual(runner.calls.length, 2);
  });

  it("finds nothing when the command crashes", async function () {
    const crash = createError.run({ signal: "SIGTERM", code: null });
    const reader = new CommandSecretReader(new CommandRunner(crash), new Logger());

    const value = await reader.read("FORGEJO_ASK_SECRET", "kwallet-query", []);

    assert.strictEqual(value, undefined);
  });

  it("logs a crash by signal with the command and the variable", async function () {
    const logger = new Logger();
    const crash = createError.run({ signal: "SIGTERM", code: null });
    const reader = new CommandSecretReader(new CommandRunner(crash), logger);

    await reader.read("FORGEJO_ASK_SECRET", "kwallet-query", []);

    assert.deepStrictEqual(logger.errors, ["kwallet-query failed for FORGEJO_ASK_SECRET (signal SIGTERM), so the backend tries the next store"]);
  });

  it("logs the error code of a command it may not run", async function () {
    const logger = new Logger();
    const reader = new CommandSecretReader(new CommandRunner(createError.run({ code: "EACCES" })), logger);

    await reader.read("FORGEJO_ASK_SECRET", "kwallet-query", []);

    assert.deepStrictEqual(logger.errors, ["kwallet-query failed for FORGEJO_ASK_SECRET (EACCES), so the backend tries the next store"]);
  });

  it("logs neither the message nor the output of a crash", async function () {
    const logger = new Logger();
    const crash = createError.run({ signal: "SIGKILL", code: null, stdout: "sk-ant-leaked" }, "Command failed: sk-ant-leaked");
    const reader = new CommandSecretReader(new CommandRunner(crash), logger);

    await reader.read("ANTHROPIC_API_KEY", "kwallet-query", []);

    const lines = [...logger.infos, ...logger.errors].join("\n");
    assert.doesNotMatch(lines, /sk-ant-leaked/);
  });

  it("runs a command again after it crashed", async function () {
    const runner = new CommandRunner(createError.run({ signal: "SIGTERM", code: null }));
    const reader = new CommandSecretReader(runner, new Logger());

    await reader.read("ANTHROPIC_API_KEY", "kwallet-query", []);
    await reader.read("FORGEJO_ASK_SECRET", "kwallet-query", []);

    assert.strictEqual(runner.calls.length, 2);
  });
});
