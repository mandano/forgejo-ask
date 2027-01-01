import type { SDKMessage } from "@anthropic-ai/claude-agent-sdk";

type ResultFields = { subtype?: string; is_error?: boolean; stop_reason?: string | null };

/**
 * Builds the few Agent SDK messages the reader looks at. The SDK's message types have many
 * required fields; the tests only need these, so the objects are narrowed by the type guard below.
 */
export default class CreateAgentMessages {
  public messageStart(parent: string | null = null): SDKMessage {
    return this.narrow({ type: "stream_event", parent_tool_use_id: parent, event: { type: "message_start", message: {} } });
  }

  public text(text: string, parent: string | null = null): SDKMessage {
    return this.narrow({
      type: "stream_event",
      parent_tool_use_id: parent,
      event: { type: "content_block_delta", index: 0, delta: { type: "text_delta", text } },
    });
  }

  public result(fields: ResultFields = {}): SDKMessage {
    return this.narrow({ type: "result", subtype: "success", is_error: false, stop_reason: "end_turn", result: "", ...fields });
  }

  public async *stream(messages: SDKMessage[]): AsyncIterable<SDKMessage> {
    for (const message of messages) {
      yield message;
    }
  }

  private narrow(value: object): SDKMessage {
    if (!CreateAgentMessages.isMessage(value)) {
      throw new Error("not a message");
    }

    return value;
  }

  private static isMessage(value: object): value is SDKMessage {
    return "type" in value;
  }
}
