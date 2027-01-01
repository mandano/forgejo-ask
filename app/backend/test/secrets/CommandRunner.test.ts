import assert from "node:assert";
import { describe, it } from "node:test";
import CommandRunner from "../../src/secrets/CommandRunner";

describe("CommandRunner", function () {
  const runner = new CommandRunner();

  it("returns the output of a command that succeeds", async function () {
    const result = await runner.run("printf", ["%s", "value"]);

    assert.deepStrictEqual(result, { started: true, exitCode: 0, stdout: "value" });
  });

  it("returns the exit code of a command that fails", async function () {
    const result = await runner.run("false", []);

    assert.deepStrictEqual(result, { started: true, exitCode: 1, stdout: "" });
  });

  it("reports a command that isn't installed as not started", async function () {
    const result = await runner.run("forgejo-ask-no-such-command", []);

    assert.deepStrictEqual(result, { started: false });
  });

  it("passes the arguments without a shell", async function () {
    const result = await runner.run("printf", ["%s", "$HOME; echo x"]);

    assert.deepStrictEqual(result, { started: true, exitCode: 0, stdout: "$HOME; echo x" });
  });
});
