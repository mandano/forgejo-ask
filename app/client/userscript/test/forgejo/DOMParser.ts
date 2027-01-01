import { parseHTML } from "linkedom";

/** The browser's `DOMParser`, backed by linkedom; records the MIME types it was asked for. */
export default class DOMParser implements globalThis.DOMParser {
  public readonly types: string[] = [];

  public parseFromString(string: string, type: DOMParserSupportedType): Document {
    this.types.push(type);
    const { document } = parseHTML(string);
    return document;
  }
}
