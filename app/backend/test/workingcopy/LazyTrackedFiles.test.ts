import assert from "node:assert";
import { describe, it } from "node:test";
import LazyTrackedFiles from "../../src/workingcopy/LazyTrackedFiles";
import LocalGitReader from "../../src/workingcopy/LocalGitReader";
import TrackedFileLister from "../../src/workingcopy/TrackedFileLister";
import GitRunner from "../git/GitRunner";

describe("LazyTrackedFiles", function () {
  it("lists nothing before the files are needed", function () {
    const git = new GitRunner("a.ts\0");

    new LazyTrackedFiles(new TrackedFileLister(new LocalGitReader(git)), "/f");

    assert.strictEqual(git.calls.length, 0);
  });

  it("lists the files once for the whole run", async function () {
    const git = new GitRunner("a.ts\0");
    const lazy = new LazyTrackedFiles(new TrackedFileLister(new LocalGitReader(git)), "/f");

    await lazy.get();
    await lazy.get();

    assert.strictEqual(git.calls.length, 1);
  });

  it("splits git's NUL-separated list", async function () {
    const lazy = new LazyTrackedFiles(new TrackedFileLister(new LocalGitReader(new GitRunner("a b.ts\0src/c.ts\0"))), "/f");

    const tracked = await lazy.get();

    assert.deepStrictEqual([tracked.hasFile("a b.ts"), tracked.hasFile("src/c.ts")], [true, true]);
  });
});
