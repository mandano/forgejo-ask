import assert from "node:assert";
import { describe, it } from "node:test";
import CommandRunner from "../../src/process/CommandRunner";

describe("CommandRunner", function () {
  const runner = new CommandRunner();

  it("returns the command's stdout", function () {
    const output = runner.run(process.execPath, ["--print", "process.env.GREETING"], { cwd: process.cwd(), env: { GREETING: "hello" } });

    assert.strictEqual(output, "hello\n");
  });

  it("runs the command in the given folder", function () {
    const output = runner.run(process.execPath, ["--print", "process.cwd()"], { cwd: "/", env: {} });

    assert.strictEqual(output, "/\n");
  });

  it("throws when the command fails", function () {
    assert.throws(function () {
      runner.run(process.execPath, ["--eval", "process.exit(3)"], { cwd: process.cwd(), env: {} });
    });
  });
});
