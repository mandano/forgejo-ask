import assert from "node:assert";
import path from "node:path";
import { afterEach, describe, it } from "node:test";
import FixtureRepository from "../../src/forgejo/FixtureRepository";
import CommandRunner from "../../src/process/CommandRunner";
import CreateTemporaryDirectory from "../CreateTemporaryDirectory";
import CreateFixtureSnapshots from "./CreateFixtureSnapshots";

describe("FixtureRepository", function () {
  const createTemporaryDirectory = new CreateTemporaryDirectory();
  const createFixtureSnapshots = new CreateFixtureSnapshots(createTemporaryDirectory);
  const runner = new CommandRunner();
  const gitEnv = { PATH: process.env.PATH };

  afterEach(function () {
    createTemporaryDirectory.remove();
  });

  it("commits a snapshot as the working tree", function () {
    const workTree = path.join(createTemporaryDirectory.run(), "work");
    const repository = new FixtureRepository(runner, createFixtureSnapshots.run(), workTree);
    repository.init();

    repository.commit("main", "Add a");

    const files = runner.run("git", ["ls-files"], { cwd: workTree, env: gitEnv });
    assert.strictEqual(files, "old.txt\nsrc/a.txt\n");
  });

  it("replaces the working tree with the next snapshot, removing files it lacks", function () {
    const workTree = path.join(createTemporaryDirectory.run(), "work");
    const repository = new FixtureRepository(runner, createFixtureSnapshots.run(), workTree);
    repository.init();
    repository.commit("main", "Add a");

    repository.commit("feature", "Change a");

    const files = runner.run("git", ["ls-files"], { cwd: workTree, env: gitEnv });
    assert.strictEqual(files, "src/a.txt\n");
  });

  it("makes the same commit in every run", function () {
    const fixtures = createFixtureSnapshots.run();
    const first = new FixtureRepository(runner, fixtures, path.join(createTemporaryDirectory.run(), "work"));
    const second = new FixtureRepository(runner, fixtures, path.join(createTemporaryDirectory.run(), "work"));
    first.init();
    second.init();

    first.commit("main", "Add a");
    second.commit("main", "Add a");

    assert.strictEqual(first.head(), second.head());
  });

  it("pushes a branch to the remote", function () {
    const remote = createTemporaryDirectory.run();
    runner.run("git", ["init", "--quiet", "--bare", "--initial-branch=main"], { cwd: remote, env: gitEnv });
    const repository = new FixtureRepository(runner, createFixtureSnapshots.run(), path.join(createTemporaryDirectory.run(), "work"));
    repository.init();
    repository.commit("main", "Add a");
    repository.branch("feature-x", "main");
    repository.commit("feature", "Change a");

    repository.push(remote, "feature-x");

    const pushed = runner.run("git", ["rev-parse", "feature-x"], { cwd: remote, env: gitEnv });
    assert.strictEqual(pushed.trim(), repository.head());
  });

  it("moves a remote branch back with a force-push", function () {
    const remote = createTemporaryDirectory.run();
    runner.run("git", ["init", "--quiet", "--bare", "--initial-branch=main"], { cwd: remote, env: gitEnv });
    const repository = new FixtureRepository(runner, createFixtureSnapshots.run(), path.join(createTemporaryDirectory.run(), "work"));
    repository.init();
    repository.commit("main", "Add a");
    const first = repository.head();
    repository.branch("feature-x", "main");
    repository.commit("feature", "Change a");
    repository.push(remote, "feature-x");

    repository.forcePush(remote, first, "feature-x");

    const pushed = runner.run("git", ["rev-parse", "feature-x"], { cwd: remote, env: gitEnv });
    assert.strictEqual(pushed.trim(), first);
  });
});
