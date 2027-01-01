import assert from "node:assert";
import { describe, it } from "node:test";
import type AskRequestBuilder from "../../src/request/AskRequestBuilder";
import CreateAskRequestBuilder from "./CreateAskRequestBuilder";
import CreatePrContext from "./CreatePrContext";

describe("AskRequestBuilder", function () {
  const context = new CreatePrContext().run();
  const fileTarget = { filePath: "src/Greeter.ts" };

  function builder(maxCharacters = 100_000): AskRequestBuilder {
    return new CreateAskRequestBuilder().run(maxCharacters);
  }

  it("includes the hunk of the line", function () {
    const target = { filePath: "src/Greeter.ts", line: { side: "right" as const, number: 2 } };

    const request = builder().build({ target, question: "Why?", history: [] }, context);

    assert.match(request.hunk, /^@@ -1,3 \+1,4 @@/);
  });

  it("asks about an orphan's file instead of its old line", function () {
    const target = { filePath: "src/Greeter.ts", line: { side: "right" as const, number: 2 }, orphaned: true };

    const request = builder().build({ target, question: "Why?", history: [] }, context);

    assert.deepStrictEqual([request.filePath, request.line, request.hunk], ["src/Greeter.ts", undefined, ""]);
  });

  it("sends no hunk for a file question", function () {
    const request = builder().build({ target: fileTarget, question: "Why?", history: [] }, context);

    assert.strictEqual(request.hunk, "");
  });

  it("sends the whole diff when it fits", function () {
    const request = builder().build({ target: fileTarget, question: "Why?", history: [] }, context);

    assert.deepStrictEqual([request.diff, request.diffTrimmed], [context.rawDiff, false]);
  });

  it("cuts a large diff down to the file", function () {
    const request = builder(10).build({ target: { filePath: "src/config.json" }, question: "Why?", history: [] }, context);

    assert.strictEqual(request.diffTrimmed, true);
    assert.match(request.diff, /^diff --git a\/src\/config.json/);
  });

  it("sends no file, line or hunk for a PR question", function () {
    const request = builder().build({ target: {}, question: "Why?", history: [] }, context);

    assert.deepStrictEqual([request.filePath, request.line, request.hunk], [undefined, undefined, ""]);
  });

  it("cuts a large diff down to the files that fit for a PR question", function () {
    const config = context.files[1];
    if (config === undefined) {
      assert.fail("fixture should have a second file");
    }

    const request = builder(config.text.length).build({ target: {}, question: "Why?", history: [] }, context);

    assert.deepStrictEqual([request.diffTrimmed, request.diff], [true, config.text]);
  });

  it("passes question, history and PR text through", function () {
    const history = [
      { role: "user" as const, text: "a" },
      { role: "assistant" as const, text: "b" },
    ];

    const request = builder().build({ target: fileTarget, question: "Why?", history }, context);

    assert.deepStrictEqual(
      [request.question, request.history],
      ["Why?", history],
    );
  });

  it("names the repository", function () {
    const request = builder().build({ target: fileTarget, question: "Why?", history: [] }, context);

    assert.strictEqual(request.repo, "spike/demo");
  });

  it("names the PR with its title and description as the target", function () {
    const request = builder().build({ target: fileTarget, question: "Why?", history: [] }, context);

    assert.deepStrictEqual(request.target, { kind: "pr", pr: 1, title: "Configurable greeting", description: "Makes it configurable." });
  });

  it("sends a commit context's target as it is", function () {
    const commitTarget = { kind: "commit" as const, sha: "a".repeat(40), title: "Refactor", message: "Body." };

    const request = builder().build({ target: fileTarget, question: "Why?", history: [] }, { ...context, target: commitTarget });

    assert.deepStrictEqual(request.target, commitTarget);
  });

  it("passes the session id through", function () {
    const request = builder().build({ target: fileTarget, question: "Why?", history: [], sessionId: "s1" }, context);

    assert.strictEqual(request.sessionId, "s1");
  });

  it("sends no session id for a first question", function () {
    const request = builder().build({ target: fileTarget, question: "Why?", history: [] }, context);

    assert.strictEqual(request.sessionId, undefined);
  });

  it("passes the mode through", function () {
    const request = builder().build({ target: fileTarget, question: "Why?", history: [], mode: "diff" }, context);

    assert.strictEqual(request.mode, "diff");
  });

  it("passes the model through", function () {
    const request = builder().build({ target: fileTarget, question: "Why?", history: [], mode: "diff", model: "local" }, context);

    assert.strictEqual(request.model, "local");
  });

  it("passes the local clone through", function () {
    const localRepoId = "a".repeat(32);
    const request = builder().build({ target: fileTarget, question: "Why?", history: [], mode: "checkout", localRepoId }, context);

    assert.strictEqual(request.localRepoId, localRepoId);
  });

  it("passes the choice to keep the clone through", function () {
    const request = builder().build({ target: fileTarget, question: "Why?", history: [], mode: "checkout", keepRepoCache: true }, context);

    assert.strictEqual(request.keepRepoCache, true);
  });
});
