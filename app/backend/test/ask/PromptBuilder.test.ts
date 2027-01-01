import assert from "node:assert";
import { describe, it } from "node:test";
import CreateContextFormatter from "./CreateContextFormatter";
import PromptBuilder from "../../src/ask/PromptBuilder";
import CreateAskRequest from "./CreateAskRequest";

describe("PromptBuilder", function () {
  const builder = new PromptBuilder(new CreateContextFormatter().run());
  const createRequest = new CreateAskRequest();

  function firstText(overrides: Parameters<CreateAskRequest["run"]>[0]): string {
    const request = createRequest.run(overrides);
    const prompt = builder.build(request);
    const first = prompt.turns[0];
    if (first === undefined) {
      assert.fail("prompt should have a first turn");
    }
    return first.text;
  }

  it("sends a single user turn for a new thread", function () {
    const request = createRequest.run();

    const prompt = builder.build(request);

    assert.deepStrictEqual(
      prompt.turns.map((turn) => turn.role),
      ["user"],
    );
  });

  it("puts the question into the first turn", function () {
    assert.match(firstText({}), /<question>\nWhy is this needed\?\n<\/question>$/);
  });

  it("includes the PR title", function () {
    assert.match(firstText({}), /<pr_title>Configurable greeting<\/pr_title>/);
  });

  it("describes a new-side line", function () {
    assert.match(firstText({}), /<target>line 3 of the new version of the file<\/target>/);
  });

  it("describes an old-side line", function () {
    assert.match(firstText({ line: { side: "left", number: 7 } }), /line 7 of the old version/);
  });

  it("describes a file question", function () {
    assert.match(firstText({ line: undefined, hunk: "" }), /<target>the whole file<\/target>/);
  });

  it("leaves out an empty hunk", function () {
    assert.doesNotMatch(firstText({ hunk: "" }), /<hunk>/);
  });

  it("marks a trimmed diff", function () {
    assert.match(firstText({ diffTrimmed: true }), /<diff note="The PR diff was too large/);
  });

  it("keeps the context in the first turn on follow-ups", function () {
    const history = [
      { role: "user" as const, text: "First?" },
      { role: "assistant" as const, text: "Because." },
    ];

    const text = firstText({ history, question: "And then?" });

    assert.match(text, /<pr_title>[\s\S]*<question>\nFirst\?\n<\/question>$/);
  });

  it("appends the follow-up question as the last turn", function () {
    const history = [
      { role: "user" as const, text: "First?" },
      { role: "assistant" as const, text: "Because." },
    ];
    const request = createRequest.run({ history, question: "And then?" });

    const prompt = builder.build(request);

    assert.deepStrictEqual(prompt.turns.slice(1), [
      { role: "assistant", text: "Because." },
      { role: "user", text: "And then?" },
    ]);
  });

  it("does not change the request history", function () {
    const history = [
      { role: "user" as const, text: "First?" },
      { role: "assistant" as const, text: "Because." },
    ];
    const request = createRequest.run({ history });

    builder.build(request);

    assert.deepStrictEqual(history, [
      { role: "user", text: "First?" },
      { role: "assistant", text: "Because." },
    ]);
  });
});
