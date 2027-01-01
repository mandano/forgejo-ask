import assert from "node:assert";
import { describe, it } from "node:test";
import AgentPromptBuilder from "../../src/agent/AgentPromptBuilder";
import MovedCommitNote from "../../src/agent/MovedCommitNote";
import CreateContextFormatter from "../ask/CreateContextFormatter";
import CreateAskRequest from "../ask/CreateAskRequest";
import CreateAgentSession from "./CreateAgentSession";

describe("AgentPromptBuilder", function () {
  const builder = new AgentPromptBuilder(new CreateContextFormatter().run(), new MovedCommitNote());
  const createRequest = new CreateAskRequest();
  const createSession = new CreateAgentSession();

  it("gives a new session the PR context", function () {
    const prompt = builder.build(createRequest.run(), createSession.run());

    assert.match(prompt, /<pr_title>Configurable greeting<\/pr_title>/);
  });

  it("ends with the question", function () {
    const prompt = builder.build(createRequest.run(), createSession.run());

    assert.match(prompt, /<question>\nWhy is this needed\?\n<\/question>$/);
  });

  it("replays earlier turns when the transcript is gone", function () {
    const history = [
      { role: "user" as const, text: "First?" },
      { role: "assistant" as const, text: "Because." },
    ];

    const prompt = builder.build(createRequest.run({ history }), createSession.run({ isNew: false }));

    assert.match(prompt, /<earlier_conversation>\n<user>\nFirst\?\n<\/user>\n<assistant>\nBecause.\n<\/assistant>/);
  });

  it("sends only target and question to a resumed session", function () {
    const prompt = builder.build(createRequest.run(), createSession.run({ resume: true }));

    assert.strictEqual(
      prompt,
      "<file>src/Greeter.ts</file>\n<target>line 3 of the new version of the file</target>\n\n<question>\nWhy is this needed?\n</question>",
    );
  });

  it("sends no file to a resumed session of a PR question", function () {
    const request = createRequest.run({ filePath: undefined, line: undefined, hunk: "" });

    const prompt = builder.build(request, createSession.run({ resume: true }));

    assert.strictEqual(prompt, "<target>the whole pull request</target>\n\n<question>\nWhy is this needed?\n</question>");
  });

  it("puts the moved-commit note between target and question of a resumed session", function () {
    const request = createRequest.run({ target: createRequest.fileTarget("b".repeat(40)) });

    const prompt = builder.build(request, createSession.run({ resume: true, sha: "a".repeat(40) }));

    assert.match(prompt, /<\/target>\n\n<note>The page now shows commit b{40}, [^\n]*<\/note>\n\n<question>/);
  });

  it("puts the moved-commit note before the question when the transcript is gone", function () {
    const history = [{ role: "user" as const, text: "First?" }];
    const request = createRequest.run({ target: createRequest.fileTarget("b".repeat(40)), history });

    const prompt = builder.build(request, createSession.run({ isNew: false, sha: "a".repeat(40) }));

    assert.match(prompt, /<\/earlier_conversation>\n\n<note>[^\n]*<\/note>\n\n<question>/);
  });

  it("adds no note while the file view shows the session's commit", function () {
    const request = createRequest.run({ target: createRequest.fileTarget("a".repeat(40)) });

    const prompt = builder.build(request, createSession.run({ resume: true, sha: "a".repeat(40) }));

    assert.doesNotMatch(prompt, /<note>/);
  });
});
