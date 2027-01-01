import assert from "node:assert";
import { afterEach, describe, it } from "node:test";
import GitCommand from "../src/GitCommand";
import CreateGitRepository from "./CreateGitRepository";

describe("GitCommand", function () {
  const createGitRepository = new CreateGitRepository();

  afterEach(function () {
    createGitRepository.remove();
  });

  it("returns the command's stdout, run inside the given folder", function () {
    const repository = createGitRepository.run();

    const result = new GitCommand(repository).run(["symbolic-ref", "--short", "HEAD"]);

    assert.strictEqual(result, "main\n");
  });

  it("throws when git fails", function () {
    const repository = createGitRepository.run();
    const git = new GitCommand(repository);

    assert.throws(function () {
      git.run(["rev-parse", "--verify", "--quiet", "no-such-ref"]);
    });
  });
});
