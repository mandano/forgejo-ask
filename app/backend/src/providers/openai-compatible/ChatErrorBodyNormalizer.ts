/**
 * Rewrites an error body that names its message outside OpenAI's `{"error": {"message"}}` shape,
 * as Mistral (`message`) and FastAPI-based servers such as vLLM (`detail`) do. The `openai` SDK
 * reads only OpenAI's shape and drops any other body, so the provider's reason would be lost.
 */
export default class ChatErrorBodyNormalizer {
  private static readonly MESSAGE_FIELDS: readonly string[] = ["message", "detail"];

  /** The body in OpenAI's shape, or `undefined` to keep it as it is. */
  public normalize(text: string): string | undefined {
    const body = this.parse(text);
    if (typeof body !== "object" || body === null || Array.isArray(body) || "error" in body) {
      return undefined;
    }

    for (const field of ChatErrorBodyNormalizer.MESSAGE_FIELDS) {
      const value: unknown = Reflect.get(body, field);
      if (typeof value === "string" && value.trim() !== "") {
        const normalized = { error: { message: value } };
        return JSON.stringify(normalized);
      }
    }

    return undefined;
  }

  private parse(text: string): unknown {
    try {
      return JSON.parse(text);
    } catch {
      return undefined;
    }
  }
}
