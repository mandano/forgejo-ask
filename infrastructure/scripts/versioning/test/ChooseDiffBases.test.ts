import assert from "node:assert";
import { describe, it } from "node:test";
import ChooseDiffBases from "../src/ChooseDiffBases";
import FindLatestReleaseCommits from "../src/FindLatestReleaseCommits";
import GitCommand from "./GitCommand";

describe("ChooseDiffBases", function () {
  const zeroSha = "0000000000000000000000000000000000000000";
  const log = "log --topo-order --format=%H %s after-sha";
  const noRelease = new GitCommand({ [log]: "after-sha feat: change\n" });

  it("starts at the latest release commits when there are any", function () {
    const git = new GitCommand({
      [log]: "after-sha feat: change\nrelease-a chore(release): bump\n",
      [`${log} --not release-a`]: "release-b chore(release): bump\n",
      [`${log} --not release-a release-b`]: "",
    });
    const chooseDiffBases = new ChooseDiffBases(new FindLatestReleaseCommits(git));

    const result = chooseDiffBases.run("before-sha", "after-sha");

    assert.deepStrictEqual(result, ["release-a", "release-b"]);
  });

  it("starts at before when there is no release commit yet", function () {
    const chooseDiffBases = new ChooseDiffBases(new FindLatestReleaseCommits(noRelease));

    const result = chooseDiffBases.run("before-sha", "after-sha");

    assert.deepStrictEqual(result, ["before-sha"]);
  });

  it("starts at the first parent of after when before is the zero SHA", function () {
    const chooseDiffBases = new ChooseDiffBases(new FindLatestReleaseCommits(noRelease));

    const result = chooseDiffBases.run(zeroSha, "after-sha");

    assert.deepStrictEqual(result, ["after-sha^"]);
  });

  it("starts at the first parent of after when before is empty", function () {
    const chooseDiffBases = new ChooseDiffBases(new FindLatestReleaseCommits(noRelease));

    const result = chooseDiffBases.run("", "after-sha");

    assert.deepStrictEqual(result, ["after-sha^"]);
  });
});
