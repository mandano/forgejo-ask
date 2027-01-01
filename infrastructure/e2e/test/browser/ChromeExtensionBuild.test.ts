import assert from "node:assert";
import { describe, it } from "node:test";
import ChromeExtensionBuild from "../../src/browser/ChromeExtensionBuild";
import CommandRunner from "../process/CommandRunner";

describe("ChromeExtensionBuild", function () {
  it("runs the release build from the repository root", function () {
    const runner = new CommandRunner();

    new ChromeExtensionBuild(runner, "/repo").run("/scratch/chrome-extension");

    const call = runner.calls[0];
    if (call === undefined) {
      assert.fail("npm should have been called");
    }

    assert.deepStrictEqual([call.command, call.args, call.options.cwd], ["npm", ["run", "--silent", "build:chrome-extension"], "/repo"]);
  });

  it("passes the output folder to the build", function () {
    const runner = new CommandRunner();

    new ChromeExtensionBuild(runner, "/repo").run("/scratch/chrome-extension");

    const call = runner.calls[0];
    if (call === undefined) {
      assert.fail("npm should have been called");
    }

    assert.strictEqual(call.options.env.FORGEJO_ASK_OUTDIR, "/scratch/chrome-extension");
  });
});
