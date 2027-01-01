import assert from "node:assert";
import { spawnSync } from "node:child_process";
import { describe, it } from "node:test";
import StdinVariables from "../../../src/service/trial/StdinVariables";

describe("StdinVariables", function () {
  const options = new StdinVariables().options();

  /** Runs the container's command as the entry point does. */
  function run(input: string, command: readonly string[]): string {
    const [program = "", ...args]: string[] = JSON.parse(options[2] ?? "[]");
    return spawnSync(program, [...args, ...command], { encoding: "utf8", input, env: { PATH: "/usr/bin:/bin" } }).stdout;
  }

  it("keeps standard input open", function () {
    assert.ok(options.includes("--interactive"));
  });

  it("gives the command the variables from standard input", function () {
    const output = run("FIRST=one\nSECOND=two\n", ["sh", "-c", 'echo "$FIRST $SECOND"']);

    assert.strictEqual(output, "one two\n");
  });

  it("takes a value as it is", function () {
    const output = run("KEY=a b=$HOME\\n'\"\n", ["printenv", "KEY"]);

    assert.strictEqual(output, "a b=$HOME\\n'\"\n");
  });
});
