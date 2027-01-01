import PrContextLoader from "../../src/request/PrContextLoader";
import UnifiedDiffParser from "../../src/diff/UnifiedDiffParser";
import HtmlParser from "../../src/forgejo/HtmlParser";
import type HttpGetInterface from "../../src/forgejo/HttpGetInterface";
import PrPageReader from "../../src/forgejo/PrPageReader";
import DOMParser from "../forgejo/DOMParser";

/** A loader for PR 1 of `spike/demo`, with the real parsers and the given HTTP double. */
export default class CreatePrContextLoader {
  public run(http: HttpGetInterface): PrContextLoader {
    const location = { kind: "pr" as const, owner: "spike", repo: "demo", number: 1 };
    const domParser = new DOMParser();
    const htmlParser = new HtmlParser(domParser);
    const diffParser = new UnifiedDiffParser();
    const pageReader = new PrPageReader();
    return new PrContextLoader(http, diffParser, htmlParser, pageReader, location);
  }
}
