/** Narrows parsed JSON to an object with string keys. */
export default class JsonObject {
  public static is(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
  }

  /** Parses a JSON file's text. `source` names the file in the error. */
  public static parse(text: string, source: string): Record<string, unknown> {
    const value: unknown = JSON.parse(text);
    if (!JsonObject.is(value)) {
      throw new Error(`${source} holds no JSON object`);
    }

    return value;
  }
}
