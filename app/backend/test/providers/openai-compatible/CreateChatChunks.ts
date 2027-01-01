/** Builds the streamed Chat Completions chunks of a text answer, as a server sends them. */
export default class CreateChatChunks {
  public run(texts: string[], finishReason = "stop"): object[] {
    const chunks: object[] = [];
    for (const text of texts) {
      chunks.push(this.chunk({ content: text }, null));
    }
    chunks.push(this.chunk({}, finishReason));
    return chunks;
  }

  private chunk(delta: object, finishReason: string | null): object {
    return {
      id: "chatcmpl-test",
      object: "chat.completion.chunk",
      created: 0,
      model: "qwen3-coder",
      choices: [{ index: 0, delta, finish_reason: finishReason }],
    };
  }
}
