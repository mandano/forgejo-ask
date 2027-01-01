/** Builds a minimal Messages API event stream for a text answer. */
export default class CreateStreamEvents {
  public run(texts: string[], stopReason = "end_turn"): object[] {
    const deltas: object[] = [];
    for (const text of texts) {
      deltas.push({ type: "content_block_delta", index: 0, delta: { type: "text_delta", text } });
    }

    return [
      {
        type: "message_start",
        message: {
          id: "msg_test",
          type: "message",
          role: "assistant",
          model: "claude-opus-5-5",
          content: [],
          stop_reason: null,
          stop_sequence: null,
          usage: { input_tokens: 1, output_tokens: 0 },
        },
      },
      { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
      ...deltas,
      { type: "content_block_stop", index: 0 },
      { type: "message_delta", delta: { stop_reason: stopReason, stop_sequence: null }, usage: { output_tokens: 2 } },
      { type: "message_stop" },
    ];
  }
}
