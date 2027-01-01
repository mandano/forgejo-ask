import assert from "node:assert";
import { describe, it } from "node:test";
import FakeAnswer from "../../src/model/FakeAnswer";

describe("FakeAnswer", function () {
  const answer = new FakeAnswer();

  it("answers with the parts as one text", function () {
    assert.strictEqual(answer.text, "The line greets the caller by name.");
  });

  it("answers with other parts when given them", function () {
    const scripted = new FakeAnswer(["Two ", "parts."]);

    assert.strictEqual(scripted.text, "Two parts.");
  });

  it("puts the text into a message's content", function () {
    const message = answer.message("claude-test", "Hello");

    assert.deepStrictEqual(Reflect.get(message, "content"), [{ type: "text", text: "Hello" }]);
  });

  it("names the requested model in the message", function () {
    const message = answer.message("claude-test", "Hello");

    assert.strictEqual(Reflect.get(message, "model"), "claude-test");
  });

  it("streams the events of a Messages API stream in order", function () {
    const events = answer.events("claude-test");
    const lines = events.map((event) => event.split("\n", 1)[0]);
    const types = ["message_start", "content_block_start", "content_block_delta", "content_block_delta", "content_block_delta", "content_block_delta", "content_block_stop", "message_delta", "message_stop"];

    assert.deepStrictEqual(lines, types.map((type) => `event: ${type}`));
  });

  it("streams one text delta per part", function () {
    const events = answer.events("claude-test");
    const deltas = events.filter((event) => event.includes("text_delta"));
    const expected = FakeAnswer.PARTS.map(function (text) {
      const data = JSON.stringify({ type: "content_block_delta", index: 0, delta: { type: "text_delta", text } });
      return `event: content_block_delta\ndata: ${data}\n\n`;
    });

    assert.deepStrictEqual(deltas, expected);
  });

  it("ends every event with a blank line and repeats its type in the data", function () {
    const events = answer.events("claude-test");

    assert.ok(events.every((event) => /^event: (\w+)\ndata: \{"type":"\1".*\}\n\n$/.test(event)));
  });
});
