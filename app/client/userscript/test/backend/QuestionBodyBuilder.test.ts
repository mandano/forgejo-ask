import assert from "node:assert";
import { describe, it } from "node:test";
import AskProtocol from "@forgejo-ask/shared/AskProtocol";
import type QuestionDto from "@forgejo-ask/shared/QuestionDto";
import QuestionBodyBuilder from "../../src/backend/QuestionBodyBuilder";

describe("QuestionBodyBuilder", function () {
  const builder = new QuestionBodyBuilder("https://git.example.org");
  const question: QuestionDto = {
    question: "Why?",
    repo: "spike/demo",
    target: { kind: "pr", pr: 4, title: "Title", description: "Description" },
    filePath: "a.ts",
    hunk: "",
    diff: "",
    diffTrimmed: false,
    history: [],
  };

  function parse(body: string): Record<string, unknown> {
    const value: unknown = JSON.parse(body);
    if (typeof value !== "object" || value === null) {
      assert.fail("the body should be a JSON object");
    }
    return { ...value };
  }

  it("sends the protocol version", function () {
    const body = parse(builder.build(question));

    assert.strictEqual(body.protocol, AskProtocol.VERSION);
  });

  it("sends the page's origin", function () {
    const body = parse(builder.build(question));

    assert.strictEqual(body.origin, "https://git.example.org");
  });

  it("keeps the target", function () {
    const body = parse(builder.build(question));

    assert.deepStrictEqual(body.target, question.target);
  });

  it("repeats a PR target as pr, prTitle and prDescription for older backends", function () {
    const body = parse(builder.build(question));

    assert.deepStrictEqual([body.pr, body.prTitle, body.prDescription], [4, "Title", "Description"]);
  });

  it("adds no PR fields to a commit question", function () {
    const commit: QuestionDto = { ...question, target: { kind: "commit", sha: "a".repeat(40), title: "t", message: "m" } };

    const body = parse(builder.build(commit));

    assert.strictEqual("pr" in body, false);
  });
});
