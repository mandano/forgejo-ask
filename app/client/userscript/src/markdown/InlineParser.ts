import type InlineMatchDto from "./InlineMatchDto";
import type InlineMatcherInterface from "./InlineMatcherInterface";
import type InlineParserInterface from "./InlineParserInterface";
import type MarkdownInlineDto from "./MarkdownInlineDto";

/** Reads the inline Markdown of a block. The first matcher that matches at a position wins. */
export default class InlineParser implements InlineParserInterface {
  public constructor(private readonly _matchers: InlineMatcherInterface[]) {}

  public parse(text: string): MarkdownInlineDto[] {
    const nodes: MarkdownInlineDto[] = [];
    let plain = "";
    let index = 0;
    while (index < text.length) {
      const match = this.matchAt(text, index);
      if (match === undefined) {
        plain += text.charAt(index);
        index += 1;
        continue;
      }

      if (plain !== "") {
        nodes.push({ kind: "text", text: plain });
        plain = "";
      }
      nodes.push(match.node);
      index = Math.max(match.next, index + 1);
    }

    if (plain !== "") {
      nodes.push({ kind: "text", text: plain });
    }
    return nodes;
  }

  private matchAt(text: string, index: number): InlineMatchDto | undefined {
    for (const matcher of this._matchers) {
      const match = matcher.match(text, index, this);
      if (match !== undefined) {
        return match;
      }
    }

    return undefined;
  }
}
