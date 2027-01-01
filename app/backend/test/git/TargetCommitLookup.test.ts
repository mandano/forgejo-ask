import assert from "node:assert";
import { afterEach, describe, it } from "node:test";
import GitAuth from "../../src/git/GitAuth";
import GitRunner from "../../src/git/GitRunner";
import PullHeadLookup from "../../src/git/PullHeadLookup";
import TargetCommitLookup from "../../src/git/TargetCommitLookup";
import CreateAskRequest from "../ask/CreateAskRequest";
import CreateTempDir from "../files/CreateTempDir";
import CreateOriginRepo from "./CreateOriginRepo";
import CreateForgejoInstances from "../forgejo/CreateForgejoInstances";

describe("TargetCommitLookup", function () {
  const temp = new CreateTempDir();
  const createRequest = new CreateAskRequest();
  const sha = "a".repeat(40);

  afterEach(async function () {
    await temp.remove();
  });

  async function createLookup(): Promise<{ lookup: TargetCommitLookup; head: string }> {
    const origin = await temp.run();
    const head = await new CreateOriginRepo().run(origin);
    const pullHeads = new PullHeadLookup(new GitRunner(process.env), new GitAuth([]), new CreateForgejoInstances().run(`file://${origin}`));
    return { lookup: new TargetCommitLookup(pullHeads), head };
  }

  it("looks a PR's head up on Forgejo", async function () {
    const { lookup, head } = await createLookup();

    assert.strictEqual(await lookup.sha("spike/demo", createRequest.prTarget(1)), head);
  });

  it("finds no head for a PR Forgejo doesn't have", async function () {
    const { lookup } = await createLookup();

    assert.strictEqual(await lookup.sha("spike/demo", createRequest.prTarget(2)), undefined);
  });

  it("takes a commit page's sha as it is", async function () {
    const { lookup } = await createLookup();

    assert.strictEqual(await lookup.sha("spike/demo", createRequest.commitTarget(sha)), sha);
  });

  it("takes a file view's sha as it is", async function () {
    const { lookup } = await createLookup();

    assert.strictEqual(await lookup.sha("spike/demo", createRequest.fileTarget(sha)), sha);
  });
});
