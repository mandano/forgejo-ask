import assert from "node:assert";
import path from "node:path";
import { afterEach, beforeEach, describe, it } from "node:test";
import type AnchoringPullRequestDto from "../../src/forgejo/AnchoringPullRequestDto";
import FixtureRepository from "../../src/forgejo/FixtureRepository";
import ForgejoApi from "../../src/forgejo/ForgejoApi";
import PushPullRequestHead from "../../src/forgejo/PushPullRequestHead";
import CommandRunner from "../../src/process/CommandRunner";
import Poll from "../../src/process/Poll";
import CreateFetch from "../CreateFetch";
import CreateTemporaryDirectory from "../CreateTemporaryDirectory";
import CreateFixtureSnapshots from "./CreateFixtureSnapshots";
import CreatePatchResponse from "./CreatePatchResponse";

describe("PushPullRequestHead", function () {
  const createTemporaryDirectory = new CreateTemporaryDirectory();
  const createFixtureSnapshots = new CreateFixtureSnapshots(createTemporaryDirectory);
  const createPatchResponse = new CreatePatchResponse();
  const runner = new CommandRunner();
  const gitEnv = { PATH: process.env.PATH };
  const user = { name: "e2e", password: "pw" };
  let remote = "";
  let repository: FixtureRepository;
  let pullRequest: AnchoringPullRequestDto;

  // The head branch starts at its second commit; the tests push the first one back.
  beforeEach(function () {
    remote = createTemporaryDirectory.run();
    runner.run("git", ["init", "--quiet", "--bare", "--initial-branch=main"], { cwd: remote, env: gitEnv });
    repository = new FixtureRepository(runner, createFixtureSnapshots.run(), path.join(createTemporaryDirectory.run(), "work"));
    repository.init();
    repository.commit("main", "Add a");
    const firstCommit = repository.head();
    repository.branch("anchoring", "main");
    repository.commit("feature", "Change a");
    const secondCommit = repository.head();
    repository.push(remote, "anchoring");
    pullRequest = { number: 5, branch: "anchoring", firstCommit, secondCommit };
  });

  afterEach(function () {
    createTemporaryDirectory.remove();
  });

  it("moves the PR's head branch to the commit", async function () {
    const fetch = new CreateFetch().run([createPatchResponse.run(pullRequest.firstCommit)]);
    const api = new ForgejoApi(fetch, "http://127.0.0.1:3100", user);
    const push = new PushPullRequestHead(repository, api, new Poll(3, 1), remote, "demo");

    await push.run(pullRequest, pullRequest.firstCommit);

    const pushed = runner.run("git", ["rev-parse", "anchoring"], { cwd: remote, env: gitEnv });
    assert.strictEqual(pushed.trim(), pullRequest.firstCommit);
  });

  it("waits until the PR's patch shows the commit", async function () {
    const createFetch = new CreateFetch();
    const fetch = createFetch.run([createPatchResponse.run(pullRequest.secondCommit), createPatchResponse.run(pullRequest.firstCommit)]);
    const api = new ForgejoApi(fetch, "http://127.0.0.1:3100", user);
    const push = new PushPullRequestHead(repository, api, new Poll(3, 1), remote, "demo");

    await push.run(pullRequest, pullRequest.firstCommit);

    assert.deepStrictEqual([createFetch.calls.length, createFetch.callAt(0).url], [2, "http://127.0.0.1:3100/api/v1/repos/e2e/demo/pulls/5.patch"]);
  });

  it("gives up when the PR never shows the commit", async function () {
    const fetch = new CreateFetch().run([createPatchResponse.run(pullRequest.secondCommit)]);
    const api = new ForgejoApi(fetch, "http://127.0.0.1:3100", user);
    const push = new PushPullRequestHead(repository, api, new Poll(2, 1), remote, "demo");

    await assert.rejects(push.run(pullRequest, pullRequest.firstCommit), /Gave up waiting for PR #5 at /);
  });
});
