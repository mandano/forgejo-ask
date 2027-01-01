import assert from "node:assert";
import { describe, it } from "node:test";
import FileQuestionRules from "../../src/http/FileQuestionRules";
import JsonFields from "../../src/http/JsonFields";
import QuestionSubjectReader from "../../src/http/QuestionSubjectReader";
import CreateAskBody from "./CreateAskBody";
import CreateAskRequestValidator from "./CreateAskRequestValidator";

describe("QuestionSubjectReader", function () {
  const fields = new JsonFields();
  const targets = new CreateAskRequestValidator().targetReader(fields);
  const reader = new QuestionSubjectReader(targets, new FileQuestionRules(fields), fields);
  const createBody = new CreateAskBody();

  it("reads a PR question's file, line and diff", function () {
    const subject = reader.read(createBody.run());

    assert.deepStrictEqual(
      [subject.filePath, subject.line, subject.diffTrimmed],
      ["src/Greeter.ts", { side: "right", number: 3 }, false],
    );
  });

  it("reads a commit question's diff", function () {
    const subject = reader.read(createBody.commit());

    assert.strictEqual(subject.diff, "diff --git a/src/Greeter.ts b/src/Greeter.ts\n");
  });

  it("requires a diff for a commit question", function () {
    assert.throws(() => reader.read(createBody.commit({ diff: undefined })), /diff must be a string/);
  });

  it("gives a file question no diff or hunk", function () {
    const subject = reader.read(createBody.file());

    assert.deepStrictEqual([subject.hunk, subject.diff, subject.diffTrimmed], ["", "", false]);
  });

  it("keeps a file question's target with its text", function () {
    const subject = reader.read(createBody.file());

    assert.deepStrictEqual(subject.target, {
      kind: "file",
      refKind: "branch",
      ref: "feat/x",
      sha: CreateAskBody.COMMIT_SHA,
      text: { text: "a\nb\nc\n", firstLine: 1, trimmed: false },
    });
  });

  it("rejects a file question's left-side line", function () {
    assert.throws(() => reader.read(createBody.file({ line: { side: "left", number: 1 } })), /line.side must be right/);
  });

  it("rejects a line without a file", function () {
    assert.throws(() => reader.read(createBody.run({ filePath: undefined })), /line needs a filePath/);
  });
});
