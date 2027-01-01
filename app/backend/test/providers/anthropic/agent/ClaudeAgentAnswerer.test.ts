import assert from "node:assert";
import { describe, it } from "node:test";
import type AgentRunDto from "../../../../src/agent/AgentRunDto";
import AgentMessageReader from "../../../../src/providers/anthropic/agent/AgentMessageReader";
import ClaudeAgentAnswerer from "../../../../src/providers/anthropic/agent/ClaudeAgentAnswerer";
import AgentQueryCalls from "./AgentQueryCalls";
import CreateAgentMessages from "./CreateAgentMessages";
import CreateAgentOptionsFactory from "./CreateAgentOptionsFactory";

describe("ClaudeAgentAnswerer", function () {
  const create = new CreateAgentMessages();
  const run: AgentRunDto = { cwd: "/w", prompt: "Why?", sessionId: "s1", resume: false };

  async function answer(calls: AgentQueryCalls, signal = new AbortController().signal): Promise<string[]> {
    const answerer = new ClaudeAgentAnswerer(calls.query(), new CreateAgentOptionsFactory().run(), new AgentMessageReader());
    const texts: string[] = [];
    for await (const event of answerer.stream(run, signal)) {
      if (event.type === "delta") {
        texts.push(event.text);
      }
    }
    return texts;
  }

  it("streams the agent's answer", async function () {
    const calls = new AgentQueryCalls([create.messageStart(), create.text("answer"), create.result()]);

    const texts = await answer(calls);

    assert.deepStrictEqual(texts, ["answer"]);
  });

  it("sends the prompt", async function () {
    const calls = new AgentQueryCalls([create.result()]);

    await answer(calls);

    const call = calls.calls[0];
    if (call === undefined) {
      assert.fail("the agent should be queried");
    }
    assert.strictEqual(call.prompt, "Why?");
  });

  it("aborts the agent when the request is aborted", async function () {
    const calls = new AgentQueryCalls([create.result()]);
    const controller = new AbortController();
    await answer(calls, controller.signal);

    controller.abort();

    const abortController = calls.calls[0]?.options.abortController;
    if (abortController === undefined) {
      assert.fail("the agent should get an abort controller");
    }
    assert.strictEqual(abortController.signal.aborted, true);
  });

  it("starts the agent aborted when the request was aborted before", async function () {
    const calls = new AgentQueryCalls([create.result()]);
    const controller = new AbortController();
    controller.abort();

    await answer(calls, controller.signal);

    const abortController = calls.calls[0]?.options.abortController;
    if (abortController === undefined) {
      assert.fail("the agent should get an abort controller");
    }
    assert.strictEqual(abortController.signal.aborted, true);
  });
});
