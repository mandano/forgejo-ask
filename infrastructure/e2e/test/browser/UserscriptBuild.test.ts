import assert from "node:assert";
import { describe, it } from "node:test";
import UserscriptBuild from "../../src/browser/UserscriptBuild";
import CommandRunner from "../process/CommandRunner";

describe("UserscriptBuild", function () {
  it("matches a PR's files, a PR's commit, a commit and a file view on the run's origin", function () {
    const build = new UserscriptBuild(new CommandRunner(), "/repo");

    const matches = build.matches("http://127.0.0.1:3100");

    assert.deepStrictEqual(matches, ["http://127.0.0.1:3100/*/*/pulls/*/files*", "http://127.0.0.1:3100/*/*/pulls/*/commits/*", "http://127.0.0.1:3100/*/*/commit/*", "http://127.0.0.1:3100/*/*/src/*"]);
  });

  it("runs the release build from the repository root", function () {
    const runner = new CommandRunner();

    new UserscriptBuild(runner, "/repo").run("http://127.0.0.1:3100", "/scratch/forgejo-ask.user.js");

    const call = runner.calls[0];
    if (call === undefined) {
      assert.fail("npm should have been called");
    }

    assert.deepStrictEqual([call.command, call.args, call.options.cwd], ["npm", ["run", "--silent", "build:userscript"], "/repo"]);
  });

  it("passes the run's matches and the output file to the build", function () {
    const runner = new CommandRunner();

    new UserscriptBuild(runner, "/repo").run("http://127.0.0.1:3100", "/scratch/forgejo-ask.user.js");

    const call = runner.calls[0];
    if (call === undefined) {
      assert.fail("npm should have been called");
    }

    assert.deepStrictEqual(
      [call.options.env.FORGEJO_ASK_MATCH, call.options.env.FORGEJO_ASK_OUTFILE],
      ["http://127.0.0.1:3100/*/*/pulls/*/files*,http://127.0.0.1:3100/*/*/pulls/*/commits/*,http://127.0.0.1:3100/*/*/commit/*,http://127.0.0.1:3100/*/*/src/*", "/scratch/forgejo-ask.user.js"],
    );
  });
});
