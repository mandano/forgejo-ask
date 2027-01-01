import assert from "node:assert";
import { describe, it } from "node:test";
import FakeAnswer from "../../src/model/FakeAnswer";
import FakeToolCalls from "../../src/model/FakeToolCalls";
import StreamEventText from "../../src/model/StreamEventText";
import CreateAgentBody from "./CreateAgentBody";

describe("FakeToolCalls", function () {
  const calls = new FakeToolCalls(new FakeAnswer(), new StreamEventText());
  const create = new CreateAgentBody();
  const question = { role: "user", content: [{ type: "text", text: "Why?" }] };

  it("are due for a question that offers the tools", function () {
    const body = create.run([question]);

    assert.strictEqual(calls.areDue(body), true);
  });

  it("aren't due once their results were sent", function () {
    const body = create.run([question, { role: "user", content: [{ type: "tool_result", tool_use_id: "toolu_fake_0", content: "" }] }]);

    assert.strictEqual(calls.areDue(body), false);
  });

  it("are due again for a follow-up", function () {
    const results = { role: "user", content: [{ type: "tool_result", tool_use_id: "toolu_fake_0", content: "" }] };
    const body = create.run([question, results, { role: "assistant", content: "Because." }, question]);

    assert.strictEqual(calls.areDue(body), true);
  });

  it("aren't due without tools, as in diff mode", function () {
    assert.strictEqual(calls.areDue({ model: "claude-test", stream: true, messages: [question] }), false);
  });

  it("aren't due when one of the tools isn't offered", function () {
    const body = create.run([question], ["Read"]);

    assert.strictEqual(calls.areDue(body), false);
  });

  it("aren't due when there are none to make", function () {
    const none = new FakeToolCalls(new FakeAnswer(), new StreamEventText(), []);
    const body = create.run([question]);

    assert.strictEqual(none.areDue(body), false);
  });

  it("aren't due for a body that isn't an object", function () {
    assert.strictEqual(calls.areDue("not json"), false);
  });

  it("stream one tool_use block per call", function () {
    const events = calls.events("claude-test");
    const starts = events.filter((event) => event.startsWith("event: content_block_start"));

    assert.strictEqual(starts.length, FakeToolCalls.CALLS.length);
  });

  it("send a call's input as JSON", function () {
    const text = calls.events("claude-test").join("");
    const input = JSON.stringify({ file_path: "src/Greeter.ts" });

    assert.ok(text.includes(JSON.stringify({ type: "input_json_delta", partial_json: input })));
  });

  it("stop the message for the tools' results", function () {
    const text = calls.events("claude-test").join("");

    assert.ok(text.includes('"stop_reason":"tool_use"'));
  });
});
