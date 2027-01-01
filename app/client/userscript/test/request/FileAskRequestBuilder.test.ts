import assert from "node:assert";
import { describe, it } from "node:test";
import type QuestionDto from "../../src/app/QuestionDto";
import FileAskRequestBuilder from "../../src/request/FileAskRequestBuilder";
import CreateFileViewPage from "../forgejo/CreateFileViewPage";
import CreateFileLocation from "./CreateFileLocation";

describe("FileAskRequestBuilder", function () {
  const builder = new FileAskRequestBuilder(new CreateFileLocation().run());
  const line = { side: "right" as const, number: 2 };
  const question: QuestionDto = { target: { filePath: "src/lib/math.ts", line }, question: "Why?", history: [], mode: "diff" };

  it("names the file view as the target, with the file's text", function () {
    const request = builder.build(question, "a\nb\n");

    assert.deepStrictEqual(request.target, {
      kind: "file",
      refKind: "branch",
      ref: "feat/x",
      sha: CreateFileViewPage.SHA,
      text: { text: "a\nb\n", firstLine: 1, trimmed: false },
    });
  });

  it("sends no text when there is none", function () {
    const request = builder.build(question, undefined);

    assert.strictEqual("text" in request.target, false);
  });

  it("asks about the page's file and the line", function () {
    const request = builder.build(question, "a");

    assert.deepStrictEqual([request.repo, request.filePath, request.line], ["spike/p11", "src/lib/math.ts", line]);
  });

  it("sends no diff and no hunk", function () {
    const request = builder.build(question, "a");

    assert.deepStrictEqual([request.diff, request.hunk, request.diffTrimmed], ["", "", false]);
  });

  it("asks an orphaned thread about the whole file", function () {
    const orphaned: QuestionDto = { ...question, target: { filePath: "src/lib/math.ts", line, orphaned: true } };

    assert.strictEqual(builder.build(orphaned, "a").line, undefined);
  });

  it("keeps the thread's session, mode, model and history", function () {
    const history = [{ role: "user" as const, text: "Q" }, { role: "assistant" as const, text: "A" }];
    const request = builder.build({ ...question, sessionId: "s1", mode: "checkout", model: "m", history }, undefined);

    assert.deepStrictEqual([request.sessionId, request.mode, request.model, request.history], ["s1", "checkout", "m", history]);
  });

  it("passes the settled local clone and cache choice on", function () {
    const request = builder.build({ ...question, localRepoId: "r1", keepRepoCache: true }, undefined);

    assert.deepStrictEqual([request.localRepoId, request.keepRepoCache], ["r1", true]);
  });
});
