import assert from "node:assert";
import { join } from "node:path";
import { afterEach, describe, it } from "node:test";
import AgentPromptBuilder from "../../src/agent/AgentPromptBuilder";
import MovedCommitNote from "../../src/agent/MovedCommitNote";
import CreateContextFormatter from "../ask/CreateContextFormatter";
import GitAuth from "../../src/git/GitAuth";
import GitRunner from "../../src/git/GitRunner";
import PullHeadLookup from "../../src/git/PullHeadLookup";
import TargetCommitLookup from "../../src/git/TargetCommitLookup";
import LocalGitReader from "../../src/workingcopy/LocalGitReader";
import WorkingCopyPromptBuilder from "../../src/workingcopy/WorkingCopyPromptBuilder";
import WorkingCopyStateFormatter from "../../src/workingcopy/WorkingCopyStateFormatter";
import WorkingCopyStateReader from "../../src/workingcopy/WorkingCopyStateReader";
import CreateAgentSession from "../agent/CreateAgentSession";
import CreateAskRequest from "../ask/CreateAskRequest";
import CreateTempDir from "../files/CreateTempDir";
import CreateLocalClone from "../git/CreateLocalClone";
import CreateOriginRepo from "../git/CreateOriginRepo";
import CreateForgejoInstances from "../forgejo/CreateForgejoInstances";

describe("WorkingCopyPromptBuilder", function () {
  const temp = new CreateTempDir();
  const git = new GitRunner(process.env);
  const createRequest = new CreateAskRequest();
  const createSession = new CreateAgentSession();

  afterEach(async function () {
    await temp.remove();
  });

  async function build(resume: boolean): Promise<string> {
    const origin = await temp.run();
    await new CreateOriginRepo().run(origin);
    const folder = join(await temp.run(), "demo");
    await new CreateLocalClone().run(origin, folder);
    const heads = new PullHeadLookup(git, new GitAuth([]), new CreateForgejoInstances().run(`file://${origin}`));
    const reader = new WorkingCopyStateReader(new LocalGitReader(git), new TargetCommitLookup(heads));
    const builder = new WorkingCopyPromptBuilder(new AgentPromptBuilder(new CreateContextFormatter().run(), new MovedCommitNote()), reader, new WorkingCopyStateFormatter());
    const session = createSession.run({ mode: "working-copy", cwd: folder, resume });
    return builder.build(createRequest.run(), session);
  }

  it("starts with where the working copy stands", async function () {
    const prompt = await build(false);

    assert.match(prompt, /^<working_copy>\nThe reviewer's local working copy is on branch main, at commit [0-9a-f]{40}\.\nThat is the PR head commit/);
  });

  it("follows with the checkout prompt and the question", async function () {
    const prompt = await build(false);

    assert.match(prompt, /<\/working_copy>\n\n[\s\S]*<question>\nWhy is this needed\?\n<\/question>$/);
  });

  it("describes the working copy again for a follow-up", async function () {
    const prompt = await build(true);

    assert.match(prompt, /^<working_copy>\n/);
  });
});
