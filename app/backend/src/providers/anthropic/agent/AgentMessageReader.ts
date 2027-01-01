import type { SDKMessage } from "@anthropic-ai/claude-agent-sdk";
import type AgentEventDto from "../../../agent/AgentEventDto";
import type ToolCallLog from "../../../agent/ToolCallLog";
import AnswerFailedError from "../../../ask/AnswerFailedError";
import AnswerRefusedError from "../../../ask/AnswerRefusedError";

/**
 * Picks the answer text out of the Agent SDK's message stream: the text deltas of the main
 * agent (not of subagents). Text from separate model turns (before and after tool calls) is
 * kept apart by a blank line. The run's hook logs the tool calls; they are passed on with the next
 * message, so they come after the text before them. Ends at the turn's result.
 */
export default class AgentMessageReader {
  public async *events(messages: AsyncIterable<SDKMessage>, calls: ToolCallLog): AsyncIterable<AgentEventDto> {
    let wroteText = false;
    let separate = false;

    for await (const message of messages) {
      for (const call of calls.drain()) {
        yield { type: "tool", call };
      }

      if (message.type === "result") {
        this.checkResult(message);
        return;
      }

      if (message.type !== "stream_event" || message.parent_tool_use_id !== null) {
        continue;
      }

      const event = message.event;
      if (event.type === "message_start" && wroteText) {
        separate = true;
      }

      if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
        if (separate) {
          yield { type: "delta", text: "\n\n" };
          separate = false;
        }
        wroteText = true;
        yield { type: "delta", text: event.delta.text };
      }
    }

    throw new AnswerFailedError("The agent stopped without finishing its answer.");
  }

  private checkResult(message: Extract<SDKMessage, { type: "result" }>): void {
    if (message.stop_reason === "refusal") {
      throw new AnswerRefusedError();
    }

    if (message.subtype === "error_max_turns") {
      throw new AnswerFailedError("The agent needed too many steps for this question. Try a narrower question.");
    }

    if (message.subtype !== "success" || message.is_error) {
      throw new AnswerFailedError("The agent failed while answering. See the backend log.");
    }
  }
}
