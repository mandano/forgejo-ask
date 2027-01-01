import InlineRenderer from "../../src/ui/InlineRenderer";
import MarkdownRenderer from "../../src/ui/MarkdownRenderer";
import CreateInlineParser from "../markdown/CreateInlineParser";
import CreateMarkdownParser from "../markdown/CreateMarkdownParser";

/** A Markdown renderer for the given document, wired like the one in `main.ts`. */
export default class CreateMarkdownRenderer {
  public run(document: Document): MarkdownRenderer {
    const blocks = new CreateMarkdownParser().run();
    const inline = new CreateInlineParser().run();
    return new MarkdownRenderer(document, blocks, new InlineRenderer(document, inline));
  }
}
