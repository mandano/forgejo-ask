import assert from "node:assert";
import { describe, it } from "node:test";
import MovedCommitNote from "../../src/agent/MovedCommitNote";
import CreateAskRequest from "../ask/CreateAskRequest";
import CreateAgentSession from "./CreateAgentSession";

describe("MovedCommitNote", function () {
  const note = new MovedCommitNote();
  const createRequest = new CreateAskRequest();
  const createSession = new CreateAgentSession();
  const started = "a".repeat(40);
  const moved = "b".repeat(40);

  it("names both commits when a file view has moved on from the session's commit", function () {
    const request = createRequest.run({ target: createRequest.fileTarget(moved) });

    const text = note.text(request, createSession.run({ sha: started }));

    assert.match(text ?? "", new RegExp(`now shows commit ${moved}, but your checkout is still at commit ${started}`));
  });

  it("says that the line numbers are the page's", function () {
    const request = createRequest.run({ target: createRequest.fileTarget(moved) });

    const text = note.text(request, createSession.run({ sha: started }));

    assert.match(text ?? "", /in your checkout the same code may be at another line, changed or gone/);
  });

  it("adds nothing while the file view shows the session's commit", function () {
    const request = createRequest.run({ target: createRequest.fileTarget(started) });

    assert.strictEqual(note.text(request, createSession.run({ sha: started })), undefined);
  });

  it("adds nothing for a session without a commit, such as the working copy", function () {
    const request = createRequest.run({ target: createRequest.fileTarget(moved) });

    assert.strictEqual(note.text(request, createSession.run({ mode: "working-copy" })), undefined);
  });

  it("adds nothing for a PR question, which carries no head commit", function () {
    assert.strictEqual(note.text(createRequest.run(), createSession.run({ sha: started })), undefined);
  });

  it("adds nothing for a commit page, whose commit can't move", function () {
    const request = createRequest.run({ target: createRequest.commitTarget(started) });

    assert.strictEqual(note.text(request, createSession.run({ sha: started })), undefined);
  });
});
