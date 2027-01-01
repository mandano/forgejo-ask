import type MarkdownBlockDto from "../markdown/MarkdownBlockDto";
import type MarkdownParser from "../markdown/MarkdownParser";
import type InlineRenderer from "./InlineRenderer";

/**
 * Turns an answer's Markdown into DOM elements. It builds every element itself and sets text
 * with text nodes, so HTML in an answer shows as text and can't inject markup into the page.
 */
export default class MarkdownRenderer {
  public constructor(
    private readonly _document: Document,
    private readonly _parser: MarkdownParser,
    private readonly _inline: InlineRenderer,
  ) {}

  public render(text: string): HTMLElement[] {
    const blocks = this._parser.parseText(text);
    return this.renderBlocks(blocks);
  }

  private renderBlocks(blocks: MarkdownBlockDto[]): HTMLElement[] {
    return blocks.map((block) => this.renderBlock(block));
  }

  private renderBlock(block: MarkdownBlockDto): HTMLElement {
    switch (block.kind) {
      case "heading":
        return this.withText(`h${block.level}`, block.text);
      case "paragraph":
        return this.withText("p", block.text);
      case "code":
        return this.code(block.text);
      case "list":
        return this.list(block.ordered, block.start, block.items);
      case "quote":
        return this.withChildren("blockquote", block.blocks);
      case "rule":
        return this._document.createElement("hr");
      case "table":
        return this.table(block.header, block.rows);
    }
  }

  private withText(tag: string, text: string): HTMLElement {
    const element = this._document.createElement(tag);
    const nodes = this._inline.render(text);
    element.append(...nodes);
    return element;
  }

  private withChildren(tag: string, blocks: MarkdownBlockDto[]): HTMLElement {
    const element = this._document.createElement(tag);
    const children = this.renderBlocks(blocks);
    element.append(...children);
    return element;
  }

  private code(text: string): HTMLElement {
    const pre = this._document.createElement("pre");
    const code = this._document.createElement("code");
    code.textContent = text;
    pre.append(code);
    return pre;
  }

  private list(ordered: boolean, start: number, items: MarkdownBlockDto[][]): HTMLElement {
    const list = this._document.createElement(ordered ? "ol" : "ul");
    if (ordered && start !== 1) {
      list.setAttribute("start", `${start}`);
    }

    const elements = items.map((item) => this.withChildren("li", item));
    list.append(...elements);
    return list;
  }

  /** Wrapped in a scroll box, so a wide table doesn't widen the panel. */
  private table(header: string[], rows: string[][]): HTMLElement {
    const wrapper = this._document.createElement("div");
    wrapper.className = "forgejo-ask-table";
    const table = this._document.createElement("table");
    const head = this._document.createElement("thead");
    const headRow = this.row("th", header);
    head.append(headRow);
    const body = this._document.createElement("tbody");
    const bodyRows = rows.map((cells) => this.row("td", cells));
    body.append(...bodyRows);
    table.append(head, body);
    wrapper.append(table);
    return wrapper;
  }

  private row(tag: "th" | "td", cells: string[]): HTMLElement {
    const row = this._document.createElement("tr");
    const elements = cells.map((cell) => this.withText(tag, cell));
    row.append(...elements);
    return row;
  }
}
