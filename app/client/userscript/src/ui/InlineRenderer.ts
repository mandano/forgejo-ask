import type InlineParserInterface from "../markdown/InlineParserInterface";
import type MarkdownInlineDto from "../markdown/MarkdownInlineDto";

/** Turns inline Markdown into DOM nodes. Text only ever goes in as text nodes, never as markup. */
export default class InlineRenderer {
  public constructor(
    private readonly _document: Document,
    private readonly _parser: InlineParserInterface,
  ) {}

  public render(text: string): Node[] {
    const nodes = this._parser.parse(text);
    return this.renderNodes(nodes);
  }

  private renderNodes(nodes: MarkdownInlineDto[]): Node[] {
    return nodes.map((node) => this.renderNode(node));
  }

  private renderNode(node: MarkdownInlineDto): Node {
    switch (node.kind) {
      case "text":
        return this._document.createTextNode(node.text);
      case "code":
        return this.code(node.text);
      case "strong":
        return this.wrap("strong", node.children);
      case "emphasis":
        return this.wrap("em", node.children);
      case "link":
        return this.link(node.href, node.children);
    }
  }

  private code(text: string): HTMLElement {
    const code = this._document.createElement("code");
    code.textContent = text;
    return code;
  }

  private wrap(tag: "strong" | "em", children: MarkdownInlineDto[]): HTMLElement {
    const element = this._document.createElement(tag);
    const rendered = this.renderNodes(children);
    element.append(...rendered);
    return element;
  }

  /** Opens in a new tab and sends no referrer, so the target doesn't learn the PR's URL. */
  private link(href: string, children: MarkdownInlineDto[]): HTMLElement {
    const link = this._document.createElement("a");
    link.href = href;
    link.target = "_blank";
    link.rel = "noopener noreferrer nofollow";
    const rendered = this.renderNodes(children);
    link.append(...rendered);
    return link;
  }
}
