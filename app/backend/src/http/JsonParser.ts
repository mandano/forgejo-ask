/** Parses JSON text; returns `undefined` instead of throwing on malformed input. */
export default class JsonParser {
  public parse(text: string): unknown {
    try {
      return JSON.parse(text);
    } catch {
      return undefined;
    }
  }
}
