import assert from "node:assert";
import { describe, it } from "node:test";
import GitFailedError from "../../src/git/GitFailedError";
import GitRunner from "../../src/git/GitRunner";

describe("GitRunner", function () {
  const runner = new GitRunner(process.env);

  it("returns trimmed stdout", async function () {
    const version = await runner.run(["--version"]);

    assert.match(version, /^git version \S+$/);
  });

  it("passes extra environment variables", async function () {
    const value = await runner.run(["config", "--get", "forgejo.test"], {
      GIT_CONFIG_COUNT: "1",
      GIT_CONFIG_KEY_0: "forgejo.test",
      GIT_CONFIG_VALUE_0: "yes",
    });

    assert.strictEqual(value, "yes");
  });

  it("rejects with a message that names only the command", async function () {
    await assert.rejects(runner.run(["no-such-command", "https://secret@example.org"]), function (error) {
      return error instanceof GitFailedError && error.message === "git no-such-command failed";
    });
  });

  it("names the subcommand after -C in the message", async function () {
    await assert.rejects(runner.run(["-C", "/", "no-such-command"]), /^GitFailedError: git no-such-command failed$/);
  });

  it("names the subcommand after -c in the message", async function () {
    await assert.rejects(runner.run(["-c", "core.fsmonitor=false", "no-such-command"]), /^GitFailedError: git no-such-command failed$/);
  });
});
