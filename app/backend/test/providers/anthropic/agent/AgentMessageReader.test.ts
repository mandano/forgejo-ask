import assert from "node:assert";
import { describe, it } from "node:test";
import type { SDKMessage } from "@anthropic-ai/claude-agent-sdk";
import AnswerFailedError from "../../../../src/ask/AnswerFailedError";
import AnswerRefusedError from "../../../../src/ask/AnswerRefusedError";
import type AgentEventDto from "../../../../src/agent/AgentEventDto";
import ToolCallLog from "../../../../src/agent/ToolCallLog";
import AgentMessageReader from "../../../../src/providers/anthropic/agent/AgentMessageReader";
import CreateAgentMessages from "./CreateAgentMessages";

describe("AgentMessageReader", function () {
  const reader = new AgentMessageReader();
  const create = new CreateAgentMessages();

  async function collect(messages: SDKMessage[]): Promise<string[]> {
    const texts: string[] = [];
    for await (const event of reader.events(create.stream(messages), new ToolCallLog())) {
      if (event.type === "delta") {
        texts.push(event.text);
      }
    }
    return texts;
  }

  /** Replays the messages; at each `null`, the hook logs a read of `a.ts`. */
  async function* withToolCall(messages: (SDKMessage | null)[], calls: ToolCallLog): AsyncIterable<SDKMessage> {
    for (const message of messages) {
      if (message === null) {
        calls.add({ name: "Read", target: "a.ts" });
      } else {
        yield message;
      }
    }
  }

  async function collectEvents(messages: (SDKMessage | null)[]): Promise<AgentEventDto[]> {
    const calls = new ToolCallLog();
    const events: AgentEventDto[] = [];
    for await (const event of reader.events(withToolCall(messages, calls), calls)) {
      events.push(event);
    }
    return events;
  }

  it("yields the text deltas", async function () {
    const texts = await collect([create.messageStart(), create.text("Hel"), create.text("lo"), create.result()]);

    assert.deepStrictEqual(texts, ["Hel", "lo"]);
  });

  it("separates the text of two model turns", async function () {
    const texts = await collect([create.messageStart(), create.text("Looking."), create.messageStart(), create.text("Done."), create.result()]);

    assert.deepStrictEqual(texts, ["Looking.", "\n\n", "Done."]);
  });

  it("skips subagent text", async function () {
    const texts = await collect([create.text("inner", "tool_1"), create.text("outer"), create.result()]);

    assert.deepStrictEqual(texts, ["outer"]);
  });

  it("rejects a refusal", async function () {
    await assert.rejects(collect([create.result({ stop_reason: "refusal" })]), AnswerRefusedError);
  });

  it("rejects when the agent ran out of turns", async function () {
    await assert.rejects(collect([create.result({ subtype: "error_max_turns", is_error: true })]), /too many steps/);
  });

  it("rejects an error result", async function () {
    await assert.rejects(collect([create.result({ is_error: true })]), AnswerFailedError);
  });

  it("rejects a stream that ends without a result", async function () {
    await assert.rejects(collect([create.text("half")]), /without finishing/);
  });

  it("reports a tool call after the text before it", async function () {
    const events = await collectEvents([create.text("Looking."), null, create.messageStart(), create.text("Done."), create.result()]);

    assert.deepStrictEqual(events, [
      { type: "delta", text: "Looking." },
      { type: "tool", call: { name: "Read", target: "a.ts" } },
      { type: "delta", text: "\n\n" },
      { type: "delta", text: "Done." },
    ]);
  });

  it("reports a tool call right before the result", async function () {
    const events = await collectEvents([null, create.result()]);

    assert.deepStrictEqual(events, [{ type: "tool", call: { name: "Read", target: "a.ts" } }]);
  });
});
