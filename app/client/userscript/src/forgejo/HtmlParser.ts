import type HtmlParserInterface from "./HtmlParserInterface";

/** `DOMParser` adapter. A parsed document runs no script and loads no image. */
export default class HtmlParser implements HtmlParserInterface {
  public constructor(private readonly _parser: DOMParser) {}

  public parse(html: string): Document {
    return this._parser.parseFromString(html, "text/html");
  }
}
