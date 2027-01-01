import type InlineMatchDto from "./InlineMatchDto";
import type InlineMatcherInterface from "./InlineMatcherInterface";

/** A code span between backtick runs of the same length. A run without its partner stays text. */
export default class CodeSpanMatcher implements InlineMatcherInterface {
  public match(text: string, index: number): InlineMatchDto | undefined {
    if (text.charAt(index) !== "`") {
      return undefined;
    }

    const opening = this.runLength(text, index);
    const contentStart = index + opening;
    const closing = this.findClosing(text, contentStart, opening);
    const fence = "`".repeat(opening);
    if (closing === undefined) {
      return { node: { kind: "text", text: fence }, next: contentStart };
    }

    const content = text.slice(contentStart, closing).replace(/\n/g, " ");
    const code = /^ .*[^ ].* $/s.test(content) ? content.slice(1, -1) : content;
    return { node: { kind: "code", text: code }, next: closing + opening };
  }

  private runLength(text: string, index: number): number {
    let end = index;
    while (text.charAt(end) === "`") {
      end += 1;
    }

    return end - index;
  }

  private findClosing(text: string, from: number, length: number): number | undefined {
    let index = text.indexOf("`", from);
    while (index !== -1) {
      const run = this.runLength(text, index);
      if (run === length) {
        return index;
      }
      index = text.indexOf("`", index + run);
    }

    return undefined;
  }
}
