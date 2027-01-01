/**
 * Builds a reasoning model's stream as Mistral sends it (recorded from `mistral-large-latest`): an
 * empty role chunk, thinking parts, then one chunk with the last thinking part and the first answer
 * text, then plain string text, then the finish reason.
 */
export default class CreateMistralChunks {
  public run(): object[] {
    return [
      this.chunk({ role: "assistant", content: "" }, null),
      this.chunk({ content: [this.thinking("The user wants")] }, null),
      this.chunk({ content: [this.thinking(" two sentences.")] }, null),
      this.chunk({ content: [this.thinking(" Looks good."), { type: "text", text: "This change" }] }, null),
      this.chunk({ content: " makes the greeting configurable." }, null),
      this.chunk({ content: "" }, "stop"),
    ];
  }

  private thinking(text: string): object {
    return { type: "thinking", thinking: [{ type: "text", text }] };
  }

  private chunk(delta: object, finishReason: string | null): object {
    return {
      id: "mistral-test",
      object: "chat.completion.chunk",
      created: 0,
      model: "mistral-large-latest",
      choices: [{ index: 0, delta, finish_reason: finishReason }],
    };
  }
}
