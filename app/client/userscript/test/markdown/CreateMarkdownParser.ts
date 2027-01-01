import FenceReader from "../../src/markdown/FenceReader";
import HeadingReader from "../../src/markdown/HeadingReader";
import ListMarkerReader from "../../src/markdown/ListMarkerReader";
import ListReader from "../../src/markdown/ListReader";
import MarkdownParser from "../../src/markdown/MarkdownParser";
import ParagraphReader from "../../src/markdown/ParagraphReader";
import QuoteReader from "../../src/markdown/QuoteReader";
import RuleReader from "../../src/markdown/RuleReader";
import TableReader from "../../src/markdown/TableReader";
import TableRowSplitter from "../../src/markdown/TableRowSplitter";

/** A block parser wired like the one in `main.ts`. */
export default class CreateMarkdownParser {
  public run(): MarkdownParser {
    const readers = [
      new FenceReader(),
      new HeadingReader(),
      new RuleReader(),
      new TableReader(new TableRowSplitter()),
      new QuoteReader(),
      new ListReader(new ListMarkerReader()),
    ];
    return new MarkdownParser(readers, new ParagraphReader(readers));
  }
}
