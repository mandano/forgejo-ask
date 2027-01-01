import type InlineMatchDto from "./InlineMatchDto";
import type InlineMatcherInterface from "./InlineMatcherInterface";
import type InlineParserInterface from "./InlineParserInterface";
import type LinkUrlGuard from "./LinkUrlGuard";

/** An inline link `[label](url "title")`. A link the guard rejects stays text. */
export default class LinkMatcher implements InlineMatcherInterface {
  public constructor(private readonly _urls: LinkUrlGuard) {}

  public match(text: string, index: number, parser: InlineParserInterface): InlineMatchDto | undefined {
    if (text.charAt(index) !== "[") {
      return undefined;
    }

    const labelEnd = this.findClosing(text, index, "[", "]");
    if (labelEnd === undefined || text.charAt(labelEnd + 1) !== "(") {
      return undefined;
    }

    const targetEnd = this.findClosing(text, labelEnd + 1, "(", ")");
    if (targetEnd === undefined) {
      return undefined;
    }

    const target = text.slice(labelEnd + 2, targetEnd);
    const url = this.url(target);
    const href = this._urls.check(url);
    if (href === undefined) {
      return undefined;
    }

    const label = text.slice(index + 1, labelEnd);
    const children = parser.parse(label);
    return { node: { kind: "link", href, children }, next: targetEnd + 1 };
  }

  /** The URL part of a link target, without an optional title and `<…>`. */
  private url(target: string): string {
    const [first = ""] = target.trim().split(/\s+/);
    return first.replace(/^<(.*)>$/, "$1");
  }

  /** The index of the bracket that closes the one at `start`, skipping nested pairs and escapes. */
  private findClosing(text: string, start: number, open: string, close: string): number | undefined {
    let depth = 0;
    for (let index = start; index < text.length; index += 1) {
      const character = text.charAt(index);
      if (character === "\\") {
        index += 1;
      } else if (character === open) {
        depth += 1;
      } else if (character === close) {
        depth -= 1;
      }
      if (depth === 0) {
        return index;
      }
    }

    return undefined;
  }
}
