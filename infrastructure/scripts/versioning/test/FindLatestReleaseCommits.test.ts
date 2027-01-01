import assert from "node:assert";
import { afterEach, beforeEach, describe, it } from "node:test";
import FindLatestReleaseCommits from "../src/FindLatestReleaseCommits";
import GitCommand from "../src/GitCommand";
import CreateCommit from "./CreateCommit";
import CreateGitRepository from "./CreateGitRepository";

describe("FindLatestReleaseCommits", function () {
  const releaseMessage = "chore(release): bump package versions [skip ci]";
  const createGitRepository = new CreateGitRepository();
  const createCommit = new CreateCommit();
  let repository: string;
  let git: GitCommand;

  beforeEach(function () {
    repository = createGitRepository.run();
    git = new GitCommand(repository);
  });

  afterEach(function () {
    createGitRepository.remove();
  });

  it("returns the newest release commit of a linear history", function () {
    createCommit.run(repository, "feat: first", { "a.txt": "1" });
    createCommit.run(repository, releaseMessage, { "a.txt": "2" });
    const newestRelease = createCommit.run(repository, releaseMessage, { "a.txt": "3" });
    createCommit.run(repository, "feat: after the release", { "a.txt": "4" });

    const result = new FindLatestReleaseCommits(git).run("HEAD");

    assert.deepStrictEqual(result, [newestRelease]);
  });

  it("returns none when there is no release commit", function () {
    createCommit.run(repository, "feat: first", { "a.txt": "1" });

    const result = new FindLatestReleaseCommits(git).run("HEAD");

    assert.deepStrictEqual(result, []);
  });

  it("ignores a commit that only mentions a release later in its subject", function () {
    createCommit.run(repository, "docs: explain chore(release): commits", { "a.txt": "1" });

    const result = new FindLatestReleaseCommits(git).run("HEAD");

    assert.deepStrictEqual(result, []);
  });

  it("returns a newer release commit reachable only through the second parent", function () {
    createCommit.run(repository, "feat: first", { "a.txt": "1" });
    createCommit.run(repository, releaseMessage, { "a.txt": "2" });
    git.run(["checkout", "--quiet", "-b", "upstream"]);
    createCommit.run(repository, "feat: merged pull request", { "b.txt": "1" });
    const upstreamRelease = createCommit.run(repository, releaseMessage, { "b.txt": "2" });
    git.run(["checkout", "--quiet", "main"]);
    createCommit.run(repository, "feat: local work", { "c.txt": "1" });
    git.run(["merge", "--quiet", "--no-ff", "--no-edit", "upstream"]);

    const result = new FindLatestReleaseCommits(git).run("HEAD");

    assert.deepStrictEqual(result, [upstreamRelease]);
  });

  it("returns both release commits of two merged lines of history", function () {
    createCommit.run(repository, "feat: first", { "a.txt": "1" });
    git.run(["checkout", "--quiet", "-b", "upstream"]);
    const upstreamRelease = createCommit.run(repository, releaseMessage, { "b.txt": "1" });
    git.run(["checkout", "--quiet", "main"]);
    const localRelease = createCommit.run(repository, releaseMessage, { "c.txt": "1" });
    git.run(["merge", "--quiet", "--no-ff", "--no-edit", "upstream"]);

    const result = new FindLatestReleaseCommits(git).run("HEAD");

    assert.deepStrictEqual(new Set(result), new Set([upstreamRelease, localRelease]));
  });
});
