import assert from "node:assert";
import { describe, it } from "node:test";
import LocalGitReader from "../../src/workingcopy/LocalGitReader";
import GitRunner from "../git/GitRunner";
import type { GitCall } from "../git/GitRunner";

describe("LocalGitReader", function () {
  async function call(args: string[]): Promise<GitCall> {
    const git = new GitRunner();
    await new LocalGitReader(git).run("/home/u/demo", args);
    const [first] = git.calls;
    if (first === undefined) {
      assert.fail("git should run");
    }

    return first;
  }

  it("runs the command in the folder with the fs monitor switched off", async function () {
    const { args } = await call(["ls-files", "-z"]);

    assert.deepStrictEqual(args, ["-C", "/home/u/demo", "-c", "core.fsmonitor=false", "ls-files", "-z"]);
  });

  it("doesn't let git take optional locks, so the index isn't refreshed", async function () {
    const { env } = await call(["status"]);

    assert.deepStrictEqual(env, { GIT_OPTIONAL_LOCKS: "0" });
  });

  it("resolves with git's output", async function () {
    const output = await new LocalGitReader(new GitRunner("abc")).run("/f", ["rev-parse", "HEAD"]);

    assert.strictEqual(output, "abc");
  });
});
